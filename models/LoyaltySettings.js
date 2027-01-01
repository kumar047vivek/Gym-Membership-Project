const mongoose = require('mongoose');

const loyaltySettingsSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'global',
      unique: true,
      immutable: true,
    },
    visitPoints: {
      type: Number,
      required: true,
      default: 10,
      min: [0, 'Visit points cannot be negative'],
    },
    renewalPoints: {
      type: Number,
      required: true,
      default: 50,
      min: [0, 'Renewal points cannot be negative'],
    },
    referralPoints: {
      type: Number,
      required: true,
      default: 100,
      min: [0, 'Referral points cannot be negative'],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        delete ret.singletonKey;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('LoyaltySettings', loyaltySettingsSchema);
