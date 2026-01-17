import User from '../models/User.js';
import Session from '../models/Session.js';
import Activity from '../models/Activity.js';
import { generateAccessToken, generateRefreshToken } from '../utils/tokenUtils.js';
import { generateTOTPSecret, verifyTOTPCode, generateBackupCodes, verifyBackupCode } from '../utils/otpUtils.js';
import { generateRiskAssessment } from '../utils/riskCalculator.js';
import { sendLoginNotification, sendOTPEmail, sendVerificationEmail } from '../services/emailService.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Register new user
 */
export const register = async (req, res) => {
  try {
    const { username, email, password, firstName, lastName } = req.body;

    // Validation
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Check if user exists
    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      return res.status(400).json({ message: 'Username or email already exists' });
    }

    // Create new user
    const newUser = new User({
      username,
      email: email.toLowerCase(),
      password,
      firstName: firstName || '',
      lastName: lastName || '',
    });

    await newUser.save();

    // Log registration activity
    await Activity.create({
      userId: newUser._id,
      activityType: 'account_created',
      description: 'Account registration',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'success',
    });

    // Send verification email
    // const verificationToken = generateVerificationToken();
    // await sendVerificationEmail(email, username, `${process.env.FRONTEND_URL}/verify?token=${verificationToken}`);

    res.status(201).json({
      message: 'Account created successfully',
      user: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
};

/**
 * Login user
 */
export const login = async (req, res) => {
  try {
    const { username, password, deviceId, deviceName } = req.body;

    // Validation
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password required' });
    }

    // Find user
    const user = await User.findOne({ $or: [{ username }, { email: username }] }).select('+password');

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check if account is locked
    if (user.isAccountLocked()) {
      return res.status(403).json({
        message: 'Account is temporarily locked. Try again later.',
        lockedUntil: user.lockedUntil,
      });
    }

    // Check if account is suspended
    if (user.status !== 'active') {
      return res.status(403).json({ message: 'Account is not active' });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      await user.incrementFailedAttempts();

      return res.status(401).json({
        message: 'Invalid credentials',
        failedAttempts: user.failedLoginAttempts,
      });
    }

    // Reset failed attempts
    await user.resetFailedAttempts();

    // Determine if device is trusted
    const isTrustedDevice = user.trustedDevices.some((d) => d.deviceId === deviceId);
    const isNewDevice = !isTrustedDevice && deviceId;

    // Calculate risk
    const riskAssessment = generateRiskAssessment(user, {
      isTrustedDevice,
      isNewDevice,
      typingSpeed: req.body.typingSpeed || null,
      location: req.body.location || null,
    });

    // Update user risk score
    user.riskScore = riskAssessment.riskScore;
    await user.save();

    // Log login activity
    const activity = await Activity.create({
      userId: user._id,
      activityType: 'login',
      description: 'User login',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      device: {
        name: deviceName || 'Unknown Device',
        type: req.body.deviceType,
        os: req.body.os,
        browser: req.body.browser,
      },
      riskScore: riskAssessment.riskScore,
      riskFactors: riskAssessment.riskFactors,
      status: 'success',
    });

    // Generate tokens
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Create session
    const session = new Session({
      userId: user._id,
      token: accessToken,
      refreshToken,
      deviceId: deviceId || uuidv4(),
      deviceName: deviceName || 'Unknown Device',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      twoFactorVerified: false, // Not verified until MFA
      riskScore: riskAssessment.riskScore,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    });

    await session.save();

    // Update user last login
    await user.updateLastLogin(req.ip, deviceName);

    // Send login notification
    await sendLoginNotification(user.email, user.getFullName(), {
      timestamp: new Date(),
      ipAddress: req.ip,
      device: deviceName || 'Unknown',
      riskLevel: riskAssessment.riskLevel,
      riskScore: riskAssessment.riskScore,
    });

    // Check if MFA is required
    const requiresMFA = user.totpEnabled && riskAssessment.requiresMFA;

    res.json({
      message: 'Login successful',
      requiresMFA,
      riskAssessment,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        fullName: user.getFullName(),
      },
      tokens: {
        accessToken,
        refreshToken,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
};

/**
 * Setup TOTP/MFA
 */
export const setupMFA = async (req, res) => {
  try {
    const user = req.user;

    // Generate TOTP secret
    const totpSetup = await generateTOTPSecret(user.email, user.username);

    // Generate backup codes
    const backupCodes = generateBackupCodes(10);

    // Store in session temporarily (not saved to DB yet)
    req.session.tempTotpSecret = totpSetup.secret;
    req.session.tempBackupCodes = backupCodes;

    res.json({
      message: 'MFA setup initiated',
      secret: totpSetup.secret,
      qrCode: totpSetup.qrCode,
      otpauthUrl: totpSetup.otpauth_url,
      backupCodes: backupCodes.map((code) => code.code),
      instructions: {
        step1: 'Scan the QR code with your authenticator app (Google Authenticator, Microsoft Authenticator, Authy, etc.)',
        step2: 'Enter the 6-digit code shown in your app to confirm',
        step3: 'Save your backup codes in a secure location',
      },
    });
  } catch (error) {
    console.error('MFA setup error:', error);
    res.status(500).json({ message: 'MFA setup failed', error: error.message });
  }
};

/**
 * Verify and confirm TOTP setup
 */
export const confirmMFASetup = async (req, res) => {
  try {
    const { totpCode } = req.body;
    const user = req.user;

    if (!totpCode) {
      return res.status(400).json({ message: 'TOTP code required' });
    }

    // Verify the code
    const tempSecret = req.session.tempTotpSecret;
    const isValid = verifyTOTPCode(tempSecret, totpCode);

    if (!isValid) {
      return res.status(400).json({ message: 'Invalid TOTP code' });
    }

    // Save TOTP secret and backup codes
    user.totpSecret = tempSecret;
    user.totpEnabled = true;
    user.backupCodes = req.session.tempBackupCodes || [];

    await user.save();

    // Clear session
    req.session.tempTotpSecret = undefined;
    req.session.tempBackupCodes = undefined;

    // Log MFA setup
    await Activity.create({
      userId: user._id,
      activityType: 'mfa_setup',
      description: 'Two-factor authentication enabled',
      ipAddress: req.ip,
      status: 'success',
    });

    res.json({
      message: 'Two-factor authentication enabled successfully',
      totpEnabled: true,
    });
  } catch (error) {
    console.error('MFA confirmation error:', error);
    res.status(500).json({ message: 'MFA confirmation failed', error: error.message });
  }
};

/**
 * Verify TOTP during login
 */
export const verifyMFACode = async (req, res) => {
  try {
    const { totpCode, backupCode } = req.body;
    const user = req.user;

    if (!user.totpEnabled) {
      return res.status(400).json({ message: 'Two-factor authentication not enabled' });
    }

    let isValid = false;
    let mfaMethod = '';

    // Try TOTP code first
    if (totpCode) {
      isValid = verifyTOTPCode(user.totpSecret, totpCode);
      mfaMethod = 'totp';
    }

    // Try backup code if TOTP failed
    if (!isValid && backupCode) {
      isValid = verifyBackupCode(user.backupCodes, backupCode);
      mfaMethod = 'backup_code';

      if (isValid) {
        await user.save(); // Save used backup codes
      }
    }

    if (!isValid) {
      await Activity.create({
        userId: user._id,
        activityType: 'mfa_verify',
        description: 'Failed MFA verification',
        ipAddress: req.ip,
        status: 'failed',
      });

      return res.status(401).json({ message: 'Invalid code' });
    }

    // Mark session as MFA verified
    req.session.twoFactorVerified = true;
    req.session.mfaMethod = mfaMethod;
    await req.session.save();

    // Log successful MFA
    await Activity.create({
      userId: user._id,
      activityType: 'mfa_verify',
      description: 'Successful MFA verification',
      ipAddress: req.ip,
      status: 'success',
    });

    res.json({
      message: 'Two-factor authentication verified',
      verified: true,
      mfaMethod,
    });
  } catch (error) {
    console.error('MFA verification error:', error);
    res.status(500).json({ message: 'MFA verification failed', error: error.message });
  }
};

/**
 * Logout user
 */
export const logout = async (req, res) => {
  try {
    const session = req.session;

    // Mark session as inactive
    session.isActive = false;
    session.revokedAt = new Date();
    session.revokedReason = 'User logout';
    await session.save();

    // Log logout
    await Activity.create({
      userId: req.user._id,
      activityType: 'logout',
      description: 'User logout',
      ipAddress: req.ip,
      status: 'success',
    });

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Logout failed', error: error.message });
  }
};

/**
 * Refresh access token
 */
export const refreshAccessToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ message: 'Refresh token required' });
    }

    // Verify refresh token and get session
    const session = await Session.findOne({ refreshToken });

    if (!session || !session.isActive) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    // Generate new access token
    const newAccessToken = generateAccessToken(session.userId);

    // Update session
    session.token = newAccessToken;
    session.lastActivityAt = new Date();
    await session.save();

    res.json({
      accessToken: newAccessToken,
      message: 'Token refreshed successfully',
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({ message: 'Token refresh failed', error: error.message });
  }
};
