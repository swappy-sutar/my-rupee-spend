import mongoose from 'mongoose';

const partnerConnectionSchema = new mongoose.Schema(
  {
    userIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 2,
        message: 'Partner connection must contain exactly 2 users',
      },
    },
    pairKey: {
      type: String,
      required: true,
      unique: true,
    },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'removed'],
      default: 'active',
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

partnerConnectionSchema.index({ userIds: 1, status: 1 });

export const PartnerConnection = mongoose.model('PartnerConnection', partnerConnectionSchema);
