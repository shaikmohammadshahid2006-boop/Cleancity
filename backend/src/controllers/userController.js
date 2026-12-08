const User = require('../models/User');
const AppError = require('../utils/AppError');

async function getProfile(req, res) {
  return res.json({
    success: true,
    user: req.user.toSafeJSON(),
  });
}

async function updateProfile(req, res, next) {
  try {
    if ('role' in req.body || 'isActive' in req.body) {
      return next(new AppError('Role and account status cannot be modified via profile update', 403));
    }

    const { name, phone } = req.body;
    const updates = {};
    if (typeof name === 'string' && name.trim()) updates.name = name.trim();
    if (typeof phone === 'string' && phone.trim()) updates.phone = phone.trim();

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return res.json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedUser.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;
    if (newPassword !== confirmNewPassword) {
      return next(new AppError('New password and confirmation do not match', 400));
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return next(new AppError('Current password is incorrect', 401));
    }

    user.password = newPassword;
    await user.save();

    return res.json({
      success: true,
      message: 'Password updated successfully',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
};
