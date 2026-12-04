import mongoose from 'mongoose';

const intimacyAuditLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    pairKey: {
      type: String,
      default: null,
      index: true,
    },
    recordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'IntimacyRecord',
      default: null,
    },
    action: {
      type: String,
      enum: [
        'CREATE_RECORD',
        'UPDATE_RECORD',
        'DELETE_RECORD',
        'SHARE_ENABLED',
        'SHARE_REVOKED',
        'PARTNER_REVIEW_ADDED',
        'CONSENT_ENABLED',
        'CONSENT_REVOKED',
        'PURGE_SHARED_RECORDS',
      ],
      required: true,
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

intimacyAuditLogSchema.index({ actorId: 1, createdAt: -1 });

export const IntimacyAuditLog = mongoose.model('IntimacyAuditLog', intimacyAuditLogSchema);
