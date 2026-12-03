import mongoose from 'mongoose';
import { TRANSPORT_TYPES, TRIP_PURPOSES, TRIP_STATUSES } from '../constants/tripConstants.js';

const participantSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['owner', 'member'],
      default: 'member',
    },
    status: {
      type: String,
      enum: ['active', 'invited', 'left'],
      default: 'active',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const tripSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Trip title is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    startLocation: {
      type: String,
      trim: true,
      minlength: 2,
      maxlength: 120,
      default: 'Home',
    },
    destination: {
      type: String,
      required: [true, 'Destination is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    tripType: {
      type: String,
      enum: ['solo', 'shared'],
      default: 'solo',
    },
    purpose: {
      type: String,
      enum: TRIP_PURPOSES,
      default: 'leisure',
    },
    transportType: {
      type: String,
      enum: TRANSPORT_TYPES,
      default: 'car',
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    startOdometer: {
      type: Number,
      min: 0,
      default: null,
    },
    endOdometer: {
      type: Number,
      min: 0,
      default: null,
    },
    totalDistanceKm: {
      type: Number,
      min: 0,
      default: 0,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    photos: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: TRIP_STATUSES,
      default: 'planned',
    },
    participants: {
      type: [participantSchema],
      default: [],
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

tripSchema.index({ ownerId: 1, isDeleted: 1, startDate: -1 });
tripSchema.index({ 'participants.userId': 1, isDeleted: 1, startDate: -1 });

export const Trip = mongoose.model('Trip', tripSchema);
