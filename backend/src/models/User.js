import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Please provide a username'],
      unique: true,
      lowercase: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
      match: [/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscore and hyphen'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an email'],
      unique: true,
      lowercase: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    firstName: {
      type: String,
      trim: true,
    },
    lastName: {
      type: String,
      trim: true,
    },
    // TOTP/OTP Configuration
    totpSecret: {
      type: String,
      select: false,
    },
    totpEnabled: {
      type: Boolean,
      default: false,
    },
    backupCodes: [
      {
        code: String,
        used: {
          type: Boolean,
          default: false,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    // Account Security
    failedLoginAttempts: {
      type: Number,
      default: 0,
    },
    lastFailedLoginAt: Date,
    lockedUntil: Date,
    lastLoginAt: Date,
    lastLoginIp: String,
    lastLoginDevice: String,
    accountLocked: {
      type: Boolean,
      default: false,
    },
    // Trusted Devices
    trustedDevices: [
      {
        deviceId: String,
        deviceName: String,
        userAgent: String,
        ipAddress: String,
        addedAt: {
          type: Date,
          default: Date.now,
        },
        lastUsedAt: Date,
      },
    ],
    // Risk Assessment
    riskScore: {
      type: Number,
      default: 0,
    },
    suspiciousActivities: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Activity',
      },
    ],
    // Email Verification
    emailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: {
      type: String,
      select: false,
    },
    emailVerificationExpiry: Date,
    // Password Reset
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpiry: Date,
    // 2FA Methods
    preferredMFAMethod: {
      type: String,
      enum: ['totp', 'email', 'sms'],
      default: 'totp',
    },
    recoveryEmail: String,
    recoveryPhone: String,
    // Settings
    settings: {
      notificationEmail: {
        type: Boolean,
        default: true,
      },
      suspiciousActivityAlert: {
        type: Boolean,
        default: true,
      },
      twoFactorRequired: {
        type: Boolean,
        default: true,
      },
      autoLogoutEnabled: {
        type: Boolean,
        default: true,
      },
      sessionTimeout: {
        type: Number,
        default: 15, // minutes
      },
    },
    // Status
    status: {
      type: String,
      enum: ['active', 'suspended', 'deleted'],
      default: 'active',
    },
    deletedAt: Date,
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  // Only hash if password has been modified
  if (!this.isModified('password')) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare passwords
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Method to check if account is locked
userSchema.methods.isAccountLocked = function () {
  return this.lockedUntil && new Date() < this.lockedUntil;
};

// Method to increment failed login attempts
userSchema.methods.incrementFailedAttempts = async function () {
  this.failedLoginAttempts += 1;
  this.lastFailedLoginAt = new Date();

  // Lock account after 5 failed attempts
  if (this.failedLoginAttempts >= 5) {
    this.lockedUntil = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
    this.accountLocked = true;
  }

  return this.save();
};

// Method to reset failed attempts
userSchema.methods.resetFailedAttempts = async function () {
  this.failedLoginAttempts = 0;
  this.lastFailedLoginAt = null;
  this.lockedUntil = null;
  this.accountLocked = false;

  return this.save();
};

// Method to update last login
userSchema.methods.updateLastLogin = async function (ip, device) {
  this.lastLoginAt = new Date();
  this.lastLoginIp = ip;
  this.lastLoginDevice = device;

  return this.save();
};

// Method to add trusted device
userSchema.methods.addTrustedDevice = function (deviceId, deviceName, userAgent, ipAddress) {
  const existingDevice = this.trustedDevices.find((d) => d.deviceId === deviceId);

  if (existingDevice) {
    existingDevice.lastUsedAt = new Date();
  } else {
    this.trustedDevices.push({
      deviceId,
      deviceName,
      userAgent,
      ipAddress,
      addedAt: new Date(),
      lastUsedAt: new Date(),
    });
  }

  return this.save();
};

// Method to get full name
userSchema.methods.getFullName = function () {
  if (this.firstName && this.lastName) {
    return `${this.firstName} ${this.lastName}`;
  }
  return this.username;
};

// Remove sensitive fields when converting to JSON
userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;
  delete user.totpSecret;
  delete user.emailVerificationToken;
  delete user.passwordResetToken;
  delete user.__v;
  return user;
};

export default mongoose.model('User', userSchema);
