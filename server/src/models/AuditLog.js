import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    sharedTripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SharedTrip',
      required: true,
      index: true,
    },
    entityType: {
      type: String,
      enum: [
        'shared_trip',
        'trip_member',
        'trip_invitation',
        'shared_expense',
        'settlement',
        'partner_transfer',
        'partner_repayment',
      ],
      required: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      enum: [
        'CREATE',
        'UPDATE',
        'DELETE',
        'INVITE',
        'ACCEPT',
        'REJECT',
        'SETTLE',
        'REPAY',
        'CANCEL',
        'INVITE_CODE_GENERATED',
        'INVITE_CODE_REVOKED',
        'JOIN_BY_CODE',
      ],
      required: true,
    },
    summary: {
      type: String,
      required: true,
      maxlength: 250,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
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

auditLogSchema.index({ sharedTripId: 1, createdAt: -1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
