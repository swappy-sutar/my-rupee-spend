import mongoose from 'mongoose';
import { MENSTRUAL_FLOW_OPTIONS } from '../constants/menstrualConstants.js';

const encryptedFieldSchema = new mongoose.Schema(
  {
    iv: { type: String, required: true },
    tag: { type: String, required: true },
    data: { type: String, required: true },
  },
  { _id: false }
);

const menstrualPeriodSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    startDate: {
      type: Date,
      required: true,
      index: true,
    },
    startDateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    endDate: {
      type: Date,
      default: null,
    },
    endDateKey: {
      type: String,
      default: null,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    flow: {
      type: String,
      enum: [...MENSTRUAL_FLOW_OPTIONS, null],
      default: null,
    },
    notesEncrypted: {
      type: encryptedFieldSchema,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

menstrualPeriodSchema.index({ userId: 1, startDate: -1 });
menstrualPeriodSchema.index({ userId: 1, startDateKey: -1 });

menstrualPeriodSchema.pre('validate', function validateDateRange(next) {
  if (this.endDate && this.startDate && this.endDate.getTime() < this.startDate.getTime()) {
    this.invalidate('endDate', 'Period end date cannot be earlier than start date');
  }
  if (this.endDateKey && this.startDateKey && this.endDateKey < this.startDateKey) {
    this.invalidate('endDateKey', 'Period end date cannot be earlier than start date');
  }
  next();
});

export const MenstrualPeriod = mongoose.model('MenstrualPeriod', menstrualPeriodSchema);
