import mongoose from 'mongoose';
import { TRIP_ACTIVITY_TYPES } from '../constants/tripConstants.js';

const tripActivitySchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    activityType: {
      type: String,
      enum: TRIP_ACTIVITY_TYPES,
      required: true,
      default: 'visited_place',
    },
    name: {
      type: String,
      required: [true, 'Activity name is required'],
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    location: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    activityAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    expenseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Expense',
      default: null,
    },
    photoUrl: {
      type: String,
      trim: true,
      default: null,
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

tripActivitySchema.index({ tripId: 1, isDeleted: 1, activityAt: 1 });

export const TripActivity = mongoose.model('TripActivity', tripActivitySchema);
