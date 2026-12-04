import mongoose from 'mongoose';
import { PAYMENT_METHODS } from '../constants/expenseConstants.js';

const partnerRepaymentSchema = new mongoose.Schema(
  {
    transferId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PartnerTransfer',
      required: true,
      index: true,
    },
    // Original transfer sender (creditor receiving the repayment)
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Original transfer receiver (partner making the repayment)
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amountPaise: {
      type: Number,
      required: [true, 'Repayment amount in paise is required'],
      min: [1, 'Repayment amount must be at least 1 paisa'],
      validate: {
        validator: Number.isInteger,
        message: 'amountPaise must be an integer',
      },
    },
    paymentMethod: {
      type: String,
      enum: {
        values: PAYMENT_METHODS,
        message: 'Invalid payment method',
      },
      required: true,
      default: 'upi',
    },
    transactionReference: {
      type: String,
      trim: true,
      maxlength: [120, 'Transaction reference must not exceed 120 characters'],
      default: '',
    },
    repaymentDate: {
      type: Date,
      required: [true, 'Repayment date is required'],
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes must not exceed 500 characters'],
      default: '',
    },
    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 120,
      default: undefined,
    },
    isReversal: {
      type: Boolean,
      default: false,
    },
    reversedRepaymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PartnerRepayment',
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

partnerRepaymentSchema.index({ transferId: 1, repaymentDate: -1, createdAt: -1 });
partnerRepaymentSchema.index({ senderId: 1, repaymentDate: -1 });
partnerRepaymentSchema.index({ receiverId: 1, repaymentDate: -1 });
partnerRepaymentSchema.index(
  { transferId: 1, recordedBy: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } },
  }
);

export const PartnerRepayment = mongoose.model('PartnerRepayment', partnerRepaymentSchema);
