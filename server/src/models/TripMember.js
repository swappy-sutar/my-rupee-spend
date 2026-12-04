import mongoose from 'mongoose';

const tripMemberSchema = new mongoose.Schema(
  {
    sharedTripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SharedTrip',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    invitedEmail: {
      type: String,
      required: false,
      lowercase: true,
      trim: true,
      default: '',
    },
    role: {
      type: String,
      enum: ['owner', 'partner', 'OWNER', 'MEMBER'],
      default: 'partner',
    },
    status: {
      type: String,
      enum: ['active', 'pending', 'rejected', 'left'],
      default: 'pending',
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    joinedAt: {
      type: Date,
      default: null,
    },
    respondedAt: {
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
        return ret;
      },
    },
  }
);

tripMemberSchema.index({ sharedTripId: 1, userId: 1 }, { unique: true });
tripMemberSchema.index({ userId: 1, status: 1 });

export const TripMember = mongoose.model('TripMember', tripMemberSchema);
