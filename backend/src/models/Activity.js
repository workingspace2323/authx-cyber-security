import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    activityType: {
      type: String,
      enum: [
        'login',
        'logout',
        'mfa_setup',
        'mfa_verify',
        'password_change',
        'device_added',
        'device_removed',
        'failed_login',
        'account_locked',
        'account_unlocked',
        'settings_changed',
        'backup_codes_generated',
      ],
      required: true,
    },
    description: String,
    ipAddress: String,
    userAgent: String,
    device: {
      name: String,
      type: String,
      os: String,
      browser: String,
    },
    riskScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    riskFactors: {
      time: Number,
      attempts: Number,
      device: Number,
      behavior: Number,
    },
    status: {
      type: String,
      enum: ['success', 'failed', 'suspicious', 'blocked'],
      default: 'success',
    },
    location: {
      country: String,
      city: String,
      latitude: Number,
      longitude: Number,
    },
    metadata: mongoose.Schema.Types.Mixed,
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
activitySchema.index({ userId: 1, createdAt: -1 });
activitySchema.index({ userId: 1, activityType: 1 });
activitySchema.index({ userId: 1, status: 1 });

export default mongoose.model('Activity', activitySchema);
