const User = require('../models/User');
const Task = require('../models/Task');
const { sendSuccess, sendError, sendNotFound } = require('../utils/response');

/**
 * GET /api/users/me
 * Get current user profile
 */
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return sendNotFound(res, 'User not found');

    // Include task summary stats
    const [taskStats] = await Task.aggregate([
      { $match: { user: user._id } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          todo: { $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] } },
          in_progress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
          done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
        },
      },
    ]);

    return sendSuccess(res, {
      user: user.toPublicJSON(),
      stats: taskStats
        ? {
            totalTasks: taskStats.total,
            todo: taskStats.todo,
            inProgress: taskStats.in_progress,
            done: taskStats.done,
            completionRate:
              taskStats.total > 0
                ? Math.round((taskStats.done / taskStats.total) * 100)
                : 0,
          }
        : { totalTasks: 0, todo: 0, inProgress: 0, done: 0, completionRate: 0 },
    });
  } catch (error) {
    return sendError(res, 'Failed to fetch profile', 500);
  }
};

/**
 * PATCH /api/users/me
 * Update current user profile
 */
const updateProfile = async (req, res) => {
  try {
    const allowedFields = ['name', 'bio', 'avatar'];
    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return sendError(res, 'No valid fields to update', 400);
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) return sendNotFound(res, 'User not found');

    return sendSuccess(res, { user: user.toPublicJSON() }, 'Profile updated successfully');
  } catch (error) {
    return sendError(res, error.message || 'Failed to update profile', 500);
  }
};

/**
 * PATCH /api/users/me/password
 * Change current user password
 */
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.userId).select('+password');
    if (!user) return sendNotFound(res, 'User not found');

    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return sendError(res, 'Current password is incorrect', 400);
    }

    user.password = newPassword;
    await user.save();

    // Revoke all refresh tokens (force re-login on all devices)
    await User.findByIdAndUpdate(req.userId, { $set: { refreshTokens: [] } });

    return sendSuccess(res, {}, 'Password changed successfully. Please login again.');
  } catch (error) {
    return sendError(res, error.message || 'Failed to change password', 500);
  }
};

/**
 * DELETE /api/users/me
 * Deactivate account
 */
const deactivateAccount = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.userId, {
      isActive: false,
      refreshTokens: [],
    });

    return sendSuccess(res, {}, 'Account deactivated successfully');
  } catch (error) {
    return sendError(res, 'Failed to deactivate account', 500);
  }
};

module.exports = { getProfile, updateProfile, changePassword, deactivateAccount };
