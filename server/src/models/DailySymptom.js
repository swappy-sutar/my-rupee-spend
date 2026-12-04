import mongoose from 'mongoose';
import { DAILY_FLOW_OPTIONS } from '../constants/menstrualConstants.js';

const encryptedFieldSchema = new mongoose.Schema(
  {
    iv: { type: String, required: true },
    tag: { type: String, required: true },
    data: { type: String, required: true },
  },
  { _id: false }
);

const dailySymptomSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    symptomsEncrypted: {
      type: encryptedFieldSchema,
      default: null,
    },
    moodEncrypted: {
      type: encryptedFieldSchema,
      default: null,
    },
    flow: {
      type: String,
      enum: [...DAILY_FLOW_OPTIONS, null],
      default: null,
    },
    painLevel: {
      type: Number,
      min: 0,
      max: 10,
      default: null,
    },
    energyLevel: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    sleepQuality: {
      type: Number,
      min: 1,
      max: 5,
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

dailySymptomSchema.index({ userId: 1, dateKey: 1 }, { unique: true });
dailySymptomSchema.index({ userId: 1, date: -1 });

export const DailySymptom = mongoose.model('DailySymptom', dailySymptomSchema);
