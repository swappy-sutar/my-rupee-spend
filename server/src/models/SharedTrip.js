import mongoose from 'mongoose';

const sharedTripSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Shared trip title is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    destination: {
      type: String,
      required: [true, 'Destination is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    budgetPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'budgetPaise must be an integer',
      },
    },
    maxMembers: {
      type: Number,
      default: 10,
      min: 2,
      max: 50,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    inviteTokenHash: {
      type: String,
      default: undefined,
    },
    inviteTokenExpiresAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['active', 'settled', 'archived'],
      default: 'active',
    },
    isDeleted: {
      type: Boolean,
      default: false,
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
        delete ret.inviteTokenHash;
        return ret;
      },
    },
  }
);

sharedTripSchema.index({ inviteTokenHash: 1 }, { unique: true, sparse: true });

export const SharedTrip = mongoose.model('SharedTrip', sharedTripSchema);
