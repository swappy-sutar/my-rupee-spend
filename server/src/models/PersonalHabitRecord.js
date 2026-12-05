import mongoose from 'mongoose';

export const HABIT_VISIBILITY = ['shared', 'private'];
export const HABIT_TIMES_OF_DAY = ['morning', 'afternoon', 'evening', 'night'];
export const HABIT_USED_ITEMS = [
  'hands',
  'video',
  'toy',
  'lube',
  'imagination',
  'audio',
  'partner_media',
  'shower',
];
export const HABIT_MOODS = [
  'relaxed',
  'happy',
  'horny',
  'stressed',
  'bored',
  'tired',
  'energetic',
];

const personalHabitRecordSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    partnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    visibility: {
      type: String,
      enum: HABIT_VISIBILITY,
      default: 'shared',
    },
    recordDate: {
      type: Date,
      required: true,
      index: true,
    },
    hasTime: {
      type: Boolean,
      default: false,
    },
    timeOfDay: {
      type: String,
      enum: HABIT_TIMES_OF_DAY,
      default: 'night',
    },
    mood: {
      type: String,
      enum: HABIT_MOODS,
      default: 'relaxed',
    },
    satisfactionRating: {
      type: Number,
      min: 1,
      max: 5,
      default: 4,
    },
    durationMinutes: {
      type: Number,
      min: 1,
      max: 240,
      default: null,
    },
    usedItems: {
      type: [String],
      default: [],
    },
    notesEncrypted: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

personalHabitRecordSchema.index({ ownerId: 1, recordDate: -1 });
personalHabitRecordSchema.index({ partnerId: 1, visibility: 1, recordDate: -1 });

export const PersonalHabitRecord = mongoose.model(
  'PersonalHabitRecord',
  personalHabitRecordSchema
);
