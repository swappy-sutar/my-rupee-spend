import mongoose from 'mongoose';
import { PAYMENT_METHODS } from '../constants/expenseConstants.js';

const contributionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Contribution amountPaise must be an integer',
      },
    },
  },
  { _id: false }
);

const splitSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    shareBasisPoints: {
      type: Number,
      min: 0,
      max: 10000,
      default: null,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Split amountPaise must be an integer',
      },
    },
  },
  { _id: false }
);

const sharedExpenseSchema = new mongoose.Schema(
  {
    sharedTripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SharedTrip',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    categoryName: {
      type: String,
      trim: true,
      maxlength: 40,
      default: 'Travel',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    totalAmountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'totalAmountPaise must be an integer',
      },
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'upi',
    },
    expenseDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    contributions: {
      type: [contributionSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: 'At least one contributor is required',
      },
    },
    splitType: {
      type: String,
      enum: ['equal', 'percentage', 'fixed'],
      required: true,
      default: 'equal',
    },
    splits: {
      type: [splitSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: 'At least one split participant is required',
      },
    },
    isRefund: {
      type: Boolean,
      default: false,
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

sharedExpenseSchema.pre('validate', function validateTotals(next) {
  const contribSum = (this.contributions || []).reduce((s, c) => s + (c.amountPaise || 0), 0);
  const splitSum = (this.splits || []).reduce((s, x) => s + (x.amountPaise || 0), 0);

  if (contribSum !== this.totalAmountPaise) {
    return next(new Error('Sum of contributions must equal totalAmountPaise'));
  }
  if (splitSum !== this.totalAmountPaise) {
    return next(new Error('Sum of splits must equal totalAmountPaise'));
  }
  return next();
});

sharedExpenseSchema.index({ sharedTripId: 1, isDeleted: 1, expenseDate: -1 });

export const SharedExpense = mongoose.model('SharedExpense', sharedExpenseSchema);
