import mongoose from 'mongoose';

const partnerNotificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    transferId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PartnerTransfer',
      default: null,
    },
    repaymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PartnerRepayment',
      default: null,
    },
    type: {
      type: String,
      enum: [
        'TRANSFER_SENT',
        'REPAYMENT_RECEIVED',
        'TRANSFER_REPAID',
        'TRANSFER_CANCELLED',
        'PARTNER_CONNECTED',
        'INTIMACY_SHARED',
        'HABIT_SHARED',
        'MENSTRUAL_SHARED',
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    amountPaise: {
      type: Number,
      default: 0,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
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

partnerNotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

export const PartnerNotification = mongoose.model(
  'PartnerNotification',
  partnerNotificationSchema
);
