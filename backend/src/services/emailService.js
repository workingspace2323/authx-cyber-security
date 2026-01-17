import nodemailer from 'nodemailer';

// Create email transporter
const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

/**
 * Send login notification email
 */
const sendLoginNotification = async (email, userName, loginDetails) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'AuthX <noreply@authx.com>',
    to: email,
    subject: 'New Login to Your AuthX Account',
    html: `
      <h2>New Login Detected</h2>
      <p>Hi ${userName},</p>
      <p>A new login to your AuthX account has been detected.</p>
      
      <h3>Login Details:</h3>
      <ul>
        <li><strong>Time:</strong> ${new Date(loginDetails.timestamp).toLocaleString()}</li>
        <li><strong>IP Address:</strong> ${loginDetails.ipAddress}</li>
        <li><strong>Device:</strong> ${loginDetails.device}</li>
        <li><strong>Risk Level:</strong> <span style="color: ${loginDetails.riskLevel === 'HIGH' ? 'red' : loginDetails.riskLevel === 'MEDIUM' ? 'orange' : 'green'}">${loginDetails.riskLevel}</span></li>
        <li><strong>Risk Score:</strong> ${loginDetails.riskScore}%</li>
      </ul>
      
      ${loginDetails.riskLevel !== 'LOW' ? '<p><strong>⚠️ Warning:</strong> This login had unusual characteristics. If this wasn\'t you, secure your account immediately.</p>' : '<p>This login appears normal.</p>'}
      
      <p>
        <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/security" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Security Settings</a>
      </p>
      
      <p>Best regards,<br>AuthX Security Team</p>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error('Email send error:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Send OTP via email
 */
const sendOTPEmail = async (email, userName, otp) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'AuthX <noreply@authx.com>',
    to: email,
    subject: 'Your AuthX Login Code',
    html: `
      <h2>Your One-Time Password</h2>
      <p>Hi ${userName},</p>
      <p>Your login code is:</p>
      
      <h1 style="font-size: 32px; font-weight: bold; color: #007bff; letter-spacing: 5px;">
        ${otp}
      </h1>
      
      <p><strong>⏱️ This code expires in 5 minutes</strong></p>
      
      <p>If you didn't request this code, please ignore this email or contact our support team.</p>
      
      <hr>
      <p style="color: #666; font-size: 12px;">
        <strong>Security Note:</strong> Never share this code with anyone. AuthX staff will never ask for this code.
      </p>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error('Email send error:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Send password reset email
 */
const sendPasswordResetEmail = async (email, userName, resetLink) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'AuthX <noreply@authx.com>',
    to: email,
    subject: 'Password Reset Request for Your AuthX Account',
    html: `
      <h2>Password Reset Request</h2>
      <p>Hi ${userName},</p>
      <p>We received a request to reset the password for your AuthX account.</p>
      
      <p>Click the link below to reset your password:</p>
      <p>
        <a href="${resetLink}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a>
      </p>
      
      <p><strong>⏱️ This link expires in 1 hour</strong></p>
      
      <p>If you didn't request a password reset, please ignore this email.</p>
      
      <hr>
      <p style="color: #666; font-size: 12px;">
        <strong>Security Note:</strong> Do not share this link with anyone.
      </p>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error('Email send error:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Send email verification link
 */
const sendVerificationEmail = async (email, userName, verificationLink) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'AuthX <noreply@authx.com>',
    to: email,
    subject: 'Verify Your Email Address',
    html: `
      <h2>Email Verification Required</h2>
      <p>Hi ${userName},</p>
      <p>Thank you for creating an AuthX account. Please verify your email address to complete your account setup.</p>
      
      <p>Click the link below to verify your email:</p>
      <p>
        <a href="${verificationLink}" style="background-color: #28a745; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Verify Email</a>
      </p>
      
      <p><strong>⏱️ This link expires in 24 hours</strong></p>
      
      <hr>
      <p style="color: #666; font-size: 12px;">
        <strong>Security Tip:</strong> Never share this link with anyone.
      </p>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error('Email send error:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Send suspicious activity alert
 */
const sendSuspiciousActivityAlert = async (email, userName, activityDetails) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'AuthX <noreply@authx.com>',
    to: email,
    subject: '🚨 Suspicious Activity Detected on Your Account',
    html: `
      <h2 style="color: #d63031;">⚠️ Suspicious Activity Alert</h2>
      <p>Hi ${userName},</p>
      <p>We detected suspicious activity on your AuthX account. Please review the details below:</p>
      
      <h3>Activity Details:</h3>
      <ul>
        <li><strong>Activity Type:</strong> ${activityDetails.type}</li>
        <li><strong>Time:</strong> ${new Date(activityDetails.timestamp).toLocaleString()}</li>
        <li><strong>IP Address:</strong> ${activityDetails.ipAddress}</li>
        <li><strong>Location:</strong> ${activityDetails.location}</li>
        <li><strong>Risk Score:</strong> ${activityDetails.riskScore}%</li>
      </ul>
      
      <p><strong style="color: #d63031;">If this wasn't you:</strong></p>
      <ol>
        <li>Change your password immediately</li>
        <li>Review your account activity</li>
        <li>Enable stronger security measures</li>
      </ol>
      
      <p>
        <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/security" style="background-color: #d63031; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Secure Your Account Now</a>
      </p>
      
      <hr>
      <p style="color: #666; font-size: 12px;">
        If you need help, contact our support team immediately.
      </p>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error('Email send error:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Send device login notification
 */
const sendDeviceLoginNotification = async (email, userName, deviceDetails) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'AuthX <noreply@authx.com>',
    to: email,
    subject: 'New Device Login to Your Account',
    html: `
      <h2>New Device Detected</h2>
      <p>Hi ${userName},</p>
      <p>We detected a login from a new device on your AuthX account.</p>
      
      <h3>Device Details:</h3>
      <ul>
        <li><strong>Device Name:</strong> ${deviceDetails.deviceName}</li>
        <li><strong>Device Type:</strong> ${deviceDetails.deviceType}</li>
        <li><strong>Browser:</strong> ${deviceDetails.browser}</li>
        <li><strong>Operating System:</strong> ${deviceDetails.os}</li>
        <li><strong>IP Address:</strong> ${deviceDetails.ipAddress}</li>
        <li><strong>Time:</strong> ${new Date(deviceDetails.timestamp).toLocaleString()}</li>
      </ul>
      
      <p>
        <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/devices" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Manage Trusted Devices</a>
      </p>
      
      <p>If this wasn't you, remove this device immediately from your account settings.</p>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error('Email send error:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Test email configuration
 */
const testEmailConfiguration = async () => {
  try {
    await transporter.verify();
    return { success: true, message: 'Email configuration is valid' };
  } catch (error) {
    console.error('Email configuration error:', error);
    return { success: false, error: error.message };
  }
};

export {
  sendLoginNotification,
  sendOTPEmail,
  sendPasswordResetEmail,
  sendVerificationEmail,
  sendSuspiciousActivityAlert,
  sendDeviceLoginNotification,
  testEmailConfiguration,
};
