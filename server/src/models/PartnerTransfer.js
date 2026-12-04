import mongoose from 'mongoose';
import { PAYMENT_METHODS } from '../constants/expenseConstants.js';

export const TRANSFER_TYPES = [
  'LOAN',
  'GIFT',
  'SUPPORT',
  'ADVANCE',
  'SAVING',
  'SPLIT',
  'HOUSEHOLD',
  'TRIP',
  'INVESTMENT',
  'EMERGENCY',
  'GOAL',
  'ALLOWANCE',
  'MEDICAL',
  'CELEBRATION',
  'OTHER',
];

export const NON_REPAYABLE_TRANSFER_TYPES = new Set([
  'GIFT',
  'SAVING',
  'HOUSEHOLD',
  'TRIP',
  'INVESTMENT',
  'EMERGENCY',
  'GOAL',
  'ALLOWANCE',
  'MEDICAL',
  'CELEBRATION',
  'OTHER',
]);

export function isNonRepayableTransferType(transferType) {
  return NON_REPAYABLE_TRANSFER_TYPES.has(transferType);
}
export const REPAYMENT_STATUSES = [
  'PENDING',
  'PARTIALLY_REPAID',
  'REPAID',
  'CANCELLED',
  'NOT_APPLICABLE',
];

const partnerTransferSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amountPaise: {
      type: Number,
      required: [true, 'Transfer amount in paise is required'],
      min: [1, 'Amount must be at least 1 paisa'],
      validate: {
        validator: Number.isInteger,
        message: 'amountPaise must be an integer',
      },
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
    },
    transferType: {
      type: String,
      enum: {
        values: TRANSFER_TYPES,
        message: 'Invalid transfer type',
      },
      required: true,
      default: 'LOAN',
    },
    purpose: {
      type: String,
      required: [true, 'Purpose is required'],
      trim: true,
      minlength: [1, 'Purpose must not be empty'],
      maxlength: [160, 'Purpose must not exceed 160 characters'],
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
    description: {
      type: String,
      trim: true,
      maxlength: [400, 'Description must not exceed 400 characters'],
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Notes must not exceed 1000 characters'],
      default: '',
    },
    transferDate: {
      type: Date,
      required: [true, 'Transfer date is required'],
      default: Date.now,
    },
    expectedRepaymentDate: {
      type: Date,
      default: null,
    },
    repaymentStatus: {
      type: String,
      enum: REPAYMENT_STATUSES,
      required: true,
      default: 'PENDING',
    },
    totalRepaidPaise: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'totalRepaidPaise cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'totalRepaidPaise must be an integer',
      },
    },
    outstandingPaise: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'outstandingPaise cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'outstandingPaise must be an integer',
      },
    },
    sharedRelationshipId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SharedTrip',
      default: null,
    },
    linkedExpenseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Expense',
      default: null,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 120,
      default: undefined,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    cancelReason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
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

partnerTransferSchema.index({ senderId: 1, isDeleted: 1, transferDate: -1 });
partnerTransferSchema.index({ receiverId: 1, isDeleted: 1, transferDate: -1 });
partnerTransferSchema.index({ senderId: 1, receiverId: 1, repaymentStatus: 1, transferDate: -1 });
partnerTransferSchema.index(
  { senderId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } },
  }
);

export const PartnerTransfer = mongoose.model('PartnerTransfer', partnerTransferSchema);
