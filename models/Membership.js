const mongoose = require('mongoose');

const membershipSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: [true, 'Member reference is required'],
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MembershipPlan',
      required: [true, 'Plan reference is required'],
    },
    planNameSnapshot: {
      type: String,
      required: true,
      trim: true,
    },
    durationDaysSnapshot: {
      type: Number,
      required: true,
      min: 1,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    expiryDate: {
      type: Date,
      required: [true, 'Expiry date is required'],
    },
    price: {
      type: Number,
      required: [true, 'Price snapshot is required'],
      min: [0, 'Price cannot be negative'],
    },
    status: {
      type: String,
      required: true,
      enum: ['active', 'expired', 'cancelled'],
      default: 'active',
    },
    transactionType: {
      type: String,
      required: true,
      enum: ['initial', 'renewal'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      required: [true, 'Created by staff reference is required'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

membershipSchema.index({ memberId: 1, startDate: -1 });
membershipSchema.index({ planId: 1 });
membershipSchema.index({ expiryDate: 1 });
membershipSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Membership', membershipSchema);
