const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: [true, 'Member reference is required'],
    },
    checkInDate: {
      type: Date,
      required: [true, 'Normalized gym-local calendar date is required'],
    },
    checkInTime: {
      type: Date,
      required: [true, 'Check-in timestamp is required'],
      default: Date.now,
    },
    checkedInBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      required: [true, 'Staff reference is required'],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

attendanceSchema.index({ memberId: 1, checkInDate: 1 }, { unique: true });
attendanceSchema.index({ checkInDate: -1 });
attendanceSchema.index({ checkInTime: -1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
