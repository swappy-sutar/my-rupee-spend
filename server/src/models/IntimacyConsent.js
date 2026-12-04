import mongoose from 'mongoose';

const userConsentEntrySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    enabled: {
      type: Boolean,
      default: false,
    },
    enabledAt: {
      type: Date,
      default: null,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const intimacyConsentSchema = new mongoose.Schema(
  {
    pairKey: {
      type: String,
      required: true,
      unique: true,
    },
    userIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 2,
        message: 'Intimacy consent must contain exactly 2 users',
      },
    },
    consents: {
      type: [userConsentEntrySchema],
      default: [],
    },
    retentionPolicy: {
      type: String,
      enum: ['revoke_access_immediately', 'delete_shared_records'],
      default: 'revoke_access_immediately',
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

intimacyConsentSchema.index({ userIds: 1 });

export const IntimacyConsent = mongoose.model('IntimacyConsent', intimacyConsentSchema);
