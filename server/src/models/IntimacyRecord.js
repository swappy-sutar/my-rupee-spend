import mongoose from 'mongoose';

const encryptedFieldSchema = new mongoose.Schema(
  {
    iv: { type: String, required: true },
    tag: { type: String, required: true },
    data: { type: String, required: true },
  },
  { _id: false }
);

export const LOCATION_TYPES = ['home', 'hotel', 'private_location', 'other', 'custom'];
export const PROTECTION_METHODS = [
  'condom',
  'other_contraception',
  'no_protection',
  'not_recorded',
  'other',
];
export const PRODUCT_PRESETS = [
  'lubricant',
  'condoms',
  'contraceptive_products',
  'other_products',
];
export const VISIBILITY_MODES = ['private', 'shared'];

const intimacyRecordSchema = new mongoose.Schema(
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
    recordDate: {
      type: Date,
      required: true,
      index: true,
    },
    hasTime: {
      type: Boolean,
      default: false,
    },
    locationType: {
      type: String,
      enum: [...LOCATION_TYPES, null],
      default: null,
    },
    locationLabelEncrypted: {
      type: encryptedFieldSchema,
      default: null,
    },
    roundsCount: {
      type: Number,
      min: 1,
      max: 50,
      default: null,
    },
    protectionMethods: {
      type: [String],
      enum: PROTECTION_METHODS,
      default: [],
    },
    productsUsed: {
      type: [String],
      enum: PRODUCT_PRESETS,
      default: [],
    },
    customProductsEncrypted: {
      type: encryptedFieldSchema,
      default: null,
    },
    notesEncrypted: {
      type: encryptedFieldSchema,
      default: null,
    },
    experienceRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    tags: {
      type: [String],
      default: [],
    },
    visibility: {
      type: String,
      enum: VISIBILITY_MODES,
      default: 'private',
      index: true,
    },
    sharingConsent: {
      sharedAt: { type: Date, default: null },
      revokedAt: { type: Date, default: null },
    },
    partnerReview: {
      rating: { type: Number, min: 1, max: 5, default: null },
      noteEncrypted: { type: encryptedFieldSchema, default: null },
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      reviewedAt: { type: Date, default: null },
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
        delete ret.notesEncrypted;
        delete ret.locationLabelEncrypted;
        delete ret.customProductsEncrypted;
        if (ret.partnerReview) {
          delete ret.partnerReview.noteEncrypted;
        }
        return ret;
      },
    },
  }
);

intimacyRecordSchema.index({ ownerId: 1, recordDate: -1 });
intimacyRecordSchema.index({ partnerId: 1, visibility: 1, recordDate: -1 });
intimacyRecordSchema.index({ ownerId: 1, visibility: 1, createdAt: -1 });

export const IntimacyRecord = mongoose.model('IntimacyRecord', intimacyRecordSchema);
