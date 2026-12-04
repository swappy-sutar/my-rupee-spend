import mongoose from 'mongoose';

export const INVITATION_STATUSES = ['ACTIVE', 'USED', 'EXPIRED', 'REVOKED'];

const tripInvitationSchema = new mongoose.Schema(
  {
    sharedTripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SharedTrip',
      required: true,
      index: true,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    codeHash: {
      type: String,
      required: true,
      select: false,
    },
    codeLength: {
      type: Number,
      required: true,
      min: 4,
      max: 6,
      default: 6,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: INVITATION_STATUSES,
      default: 'ACTIVE',
    },
    usedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    usedAt: {
      type: Date,
      default: null,
    },
    revokedAt: {
      type: Date,
      default: null,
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
        delete ret.codeHash;
        return ret;
      },
    },
  }
);

tripInvitationSchema.index({ sharedTripId: 1, status: 1, createdAt: -1 });
tripInvitationSchema.index({ codeHash: 1, status: 1 });
// Cleanup expired invitations 24 hours after expiry; validation always checks expiresAt directly.
tripInvitationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 86400 });

export const TripInvitation = mongoose.model('TripInvitation', tripInvitationSchema);
