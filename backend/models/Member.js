const mongoose = require('mongoose');

const VALID_WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const attendanceScheduleSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['daily', 'custom'],
      default: 'daily',
      required: true,
    },
    days: {
      type: [String],
      default: [],
      validate: {
        validator(days) {
          if (!Array.isArray(days)) return false;
          return days.every((d) => VALID_WEEKDAYS.includes(String(d).toLowerCase()));
        },
        message: 'Custom schedule days must contain valid weekday names (monday-sunday)',
      },
    },
    enabled: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  { _id: false }
);

const memberSchema = new mongoose.Schema(
  {
    memberCode: {
      type: String,
      required: [true, 'Member code is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: [120, 'Name cannot exceed 120 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      validate: {
        validator(v) {
          if (!v) return true;
          return /^\S+@\S+\.\S+$/.test(v);
        },
        message: 'Please provide a valid email address',
      },
    },
    gender: {
      type: String,
      enum: ['', 'male', 'female', 'other', 'prefer_not_to_say'],
      default: '',
    },
    dateOfBirth: {
      type: Date,
      default: null,
    },
    address: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Address cannot exceed 300 characters'],
    },
    emergencyContact: {
      type: String,
      trim: true,
      default: '',
    },
    membershipPlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MembershipPlan',
      required: [true, 'Membership plan is required'],
    },
    membershipStartDate: {
      type: Date,
      required: [true, 'Membership start date is required'],
    },
    membershipExpiryDate: {
      type: Date,
      required: [true, 'Membership expiry date is required'],
    },
    membershipStatus: {
      type: String,
      required: true,
      enum: ['active', 'expiring_soon', 'expired', 'cancelled'],
      default: 'active',
    },
    attendanceSchedule: {
      type: attendanceScheduleSchema,
      required: true,
      default: () => ({ type: 'daily', days: [], enabled: true }),
    },
    loyaltyPoints: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Loyalty points cannot be negative'],
    },
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      default: null,
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true,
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

memberSchema.index({ name: 'text', phone: 'text', email: 'text', memberCode: 'text' });
memberSchema.index({ membershipExpiryDate: 1 });
memberSchema.index({ membershipPlanId: 1 });
memberSchema.index({ createdAt: -1 });
memberSchema.index({ referredBy: 1 });

memberSchema.pre('validate', function (next) {
  if (this.referredBy && this._id && this.referredBy.toString() === this._id.toString()) {
    return next(new Error('A member cannot refer themselves'));
  }

  if (this.attendanceSchedule?.type === 'custom') {
    const uniqueDays = [...new Set((this.attendanceSchedule.days || []).map((d) => String(d).toLowerCase()))];
    if (uniqueDays.length === 0) {
      return next(new Error('Custom attendance schedule must include at least one weekday'));
    }
    this.attendanceSchedule.days = uniqueDays;
  } else if (this.attendanceSchedule?.type === 'daily') {
    this.attendanceSchedule.days = [];
  }

  next();
});

module.exports = mongoose.model('Member', memberSchema);
