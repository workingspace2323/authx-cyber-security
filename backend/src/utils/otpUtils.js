import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import crypto from 'crypto';

/**
 * Generate TOTP secret and QR code for user
 */
const generateTOTPSecret = async (userEmail, username) => {
  const secret = speakeasy.generateSecret({
    name: `${process.env.TOTP_APP_NAME || 'AuthX'} (${userEmail})`,
    issuer: process.env.TOTP_APP_NAME || 'AuthX',
    length: 32,
  });

  // Generate QR code
  const qrCodeDataUrl = await QRCode.toDataURL(secret.otpauth_url);

  return {
    secret: secret.base32,
    otpauth_url: secret.otpauth_url,
    qrCode: qrCodeDataUrl,
  };
};

/**
 * Verify TOTP code
 */
const verifyTOTPCode = (secret, token) => {
  return speakeasy.totp.verify({
    secret,
    encoding: 'base32',
    token,
    window: parseInt(process.env.TOTP_WINDOW || 1),
  });
};

/**
 * Generate backup codes for account recovery
 */
const generateBackupCodes = (count = 10) => {
  const codes = [];

  for (let i = 0; i < count; i++) {
    const code = crypto.randomBytes(4).toString('hex').toUpperCase();
    const formattedCode = `${code.substring(0, 4)}-${code.substring(4, 8)}`;

    codes.push({
      code: formattedCode,
      used: false,
    });
  }

  return codes;
};

/**
 * Verify backup code
 */
const verifyBackupCode = (backupCodes, enteredCode) => {
  const code = backupCodes.find((c) => c.code === enteredCode && !c.used);

  if (code) {
    code.used = true;
    code.usedAt = new Date();
    return true;
  }

  return false;
};

/**
 * Generate email OTP code
 */
const generateEmailOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Verify email OTP
 */
const verifyEmailOTP = (enteredOTP, storedOTP, expiryTime) => {
  if (!storedOTP || !expiryTime) {
    return false;
  }

  // Check if OTP is expired (5 minutes default)
  if (new Date() > new Date(expiryTime)) {
    return false;
  }

  return enteredOTP === storedOTP;
};

/**
 * Check if TOTP is within acceptable time window
 */
const isTOTPWithinWindow = (secret, token, windowMinutes = 1) => {
  const tokenTime = parseInt(token);
  const currentTime = Math.floor(Date.now() / 30000);
  const window = windowMinutes;

  return Math.abs(tokenTime - currentTime) <= window;
};

export {
  generateTOTPSecret,
  verifyTOTPCode,
  generateBackupCodes,
  verifyBackupCode,
  generateEmailOTP,
  verifyEmailOTP,
  isTOTPWithinWindow,
};
