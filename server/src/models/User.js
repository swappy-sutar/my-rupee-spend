import mongoose from 'mongoose';
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from '../constants/appConstants.js';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name must not exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    avatarUrl: {
      type: String,
      default: null,
    },
    gender: {
      type: String,
      enum: ['female', 'male'],
      default: null,
    },
    defaultCurrency: {
      type: String,
      enum: ['INR'],
      default: DEFAULT_CURRENCY,
    },
    timezone: {
      type: String,
      default: DEFAULT_TIMEZONE,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'tokenVersion must be an integer',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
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
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

export const User = mongoose.model('User', userSchema);
