import mongoose from 'mongoose';

const settlementSchema = new mongoose.Schema(
  {
    sharedTripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SharedTrip',
      required: true,
      index: true,
    },
    fromUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    toUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'amountPaise must be an integer',
      },
    },
    method: {
      type: String,
      enum: ['upi', 'cash', 'bank_transfer', 'other'],
      default: 'upi',
    },
    settledAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: undefined,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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
        return ret;
      },
    },
  }
);

settlementSchema.index({ sharedTripId: 1, isDeleted: 1, settledAt: -1 });
settlementSchema.index({ sharedTripId: 1, idempotencyKey: 1 }, { unique: true, sparse: true });

export const Settlement = mongoose.model('Settlement', settlementSchema);
