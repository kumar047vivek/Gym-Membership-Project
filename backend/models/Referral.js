const mongoose = require('mongoose');

const referralSchema = new mongoose.Schema(
  {
    referrerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: [true, 'Referrer member is required'],
    },
    referredMemberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: [true, 'Referred member is required'],
      unique: true,
    },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'rewarded', 'cancelled'],
      default: 'pending',
    },
    rewardPoints: {
      type: Number,
      required: true,
      min: [0, 'Reward points cannot be negative'],
      default: 100,
    },
    rewardedAt: {
      type: Date,
      default: null,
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

referralSchema.index({ referrerId: 1, createdAt: -1 });
referralSchema.index({ status: 1 });

referralSchema.pre('validate', function (next) {
  if (
    this.referrerId &&
    this.referredMemberId &&
    this.referrerId.toString() === this.referredMemberId.toString()
  ) {
    return next(new Error('Referrer and referred member cannot be the same'));
  }
  next();
});

module.exports = mongoose.model('Referral', referralSchema);
