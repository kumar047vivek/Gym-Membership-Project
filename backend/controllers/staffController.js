const Staff = require('../models/Staff');
const ApiError = require('../utils/ApiError');

/**
 * GET /api/staff (Admin)
 */
const listStaff = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.role && ['admin', 'staff'].includes(req.query.role)) {
      filter.role = req.query.role;
    }
    if (req.query.isActive !== undefined && req.query.isActive !== '') {
      filter.isActive = req.query.isActive === 'true';
    }
    if (req.query.search && req.query.search.trim()) {
      const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const [staff, total] = await Promise.all([
      Staff.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Staff.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: 'Staff accounts retrieved',
      data: {
        staff,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/staff (Admin)
 */
const createStaff = async (req, res, next) => {
  try {
    const { name, email, password, role = 'staff' } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();

    const existing = await Staff.findOne({ email: normalizedEmail });
    if (existing) {
      throw ApiError.conflict('A staff account with this email already exists');
    }

    const staff = await Staff.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'Staff account created successfully',
      data: { staff: staff.toJSON() },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/staff/:id (Admin)
 */
const getStaffById = async (req, res, next) => {
  try {
    const staff = await Staff.findById(req.params.id).select('-password');
    if (!staff) {
      throw ApiError.notFound('Staff account not found');
    }

    res.status(200).json({
      success: true,
      message: 'Staff details retrieved',
      data: { staff: staff.toJSON() },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/staff/:id (Admin)
 */
const updateStaff = async (req, res, next) => {
  try {
    const staff = await Staff.findById(req.params.id).select('+password');
    if (!staff) {
      throw ApiError.notFound('Staff account not found');
    }

    const { name, email, password, role, isActive } = req.body;

    // Prevent admin from accidentally demoting or deactivating themselves
    if (staff._id.toString() === req.user._id.toString()) {
      if (isActive === false) {
        throw ApiError.badRequest('You cannot deactivate your own account');
      }
      if (role && role !== 'admin') {
        throw ApiError.badRequest('You cannot remove your own admin role');
      }
    }

    if (email && email.trim().toLowerCase() !== staff.email) {
      const normalized = email.trim().toLowerCase();
      const conflict = await Staff.findOne({ email: normalized, _id: { $ne: staff._id } });
      if (conflict) {
        throw ApiError.conflict('Another account already uses this email');
      }
      staff.email = normalized;
    }

    if (name !== undefined) staff.name = String(name).trim();
    if (role !== undefined) staff.role = role;
    if (isActive !== undefined) staff.isActive = Boolean(isActive);
    if (password && String(password).trim() !== '') {
      staff.password = password;
    }

    await staff.save();

    res.status(200).json({
      success: true,
      message: 'Staff account updated successfully',
      data: { staff: staff.toJSON() },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/staff/:id/status (Admin)
 */
const updateStaffStatus = async (req, res, next) => {
  try {
    const staff = await Staff.findById(req.params.id).select('-password');
    if (!staff) {
      throw ApiError.notFound('Staff account not found');
    }

    const nextStatus =
      typeof req.body.isActive === 'boolean' ? req.body.isActive : !staff.isActive;

    if (staff._id.toString() === req.user._id.toString() && nextStatus === false) {
      throw ApiError.badRequest('You cannot deactivate your own account');
    }

    staff.isActive = nextStatus;
    await staff.save();

    res.status(200).json({
      success: true,
      message: `Staff account ${nextStatus ? 'activated' : 'deactivated'} successfully`,
      data: { staff: staff.toJSON() },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listStaff,
  createStaff,
  getStaffById,
  updateStaff,
  updateStaffStatus,
};
