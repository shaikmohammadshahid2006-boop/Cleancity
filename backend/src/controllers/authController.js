const User = require('../models/User');
const { ROLES } = require('../config/constants');
const { env } = require('../config/env');
const { signAccessToken } = require('../utils/jwt');
const { verifySharedSecret } = require('../utils/security');
const AppError = require('../utils/AppError');

function attachAuthCookie(res, token) {
  const isProd = env.nodeEnv === 'production';
  res.cookie('cleancity_token', token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

async function register(req, res, next) {
  try {
    const { name, email, phone, password, confirmPassword, role, workerAccessPassword } = req.body;

    if (password !== confirmPassword) {
      return next(new AppError('Password and confirm password do not match', 400));
    }

    const requestedRole = role === ROLES.WORKER ? ROLES.WORKER : ROLES.CITIZEN;
    if (role && ![ROLES.CITIZEN, ROLES.WORKER].includes(role)) {
      return next(new AppError('Public registration only supports Citizen or Field Worker roles', 403));
    }

    if (requestedRole === ROLES.WORKER) {
      if (!verifySharedSecret(workerAccessPassword, env.workerAccessPassword)) {
        return next(new AppError('Invalid shared worker access password', 403));
      }
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return next(new AppError('An account with this email already exists', 409));
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      phone,
      password,
      role: requestedRole,
      isActive: true,
    });

    const token = signAccessToken(user);
    attachAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: `${requestedRole === ROLES.WORKER ? 'Field worker' : 'Citizen'} registered successfully`,
      token,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

async function loginCitizen(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email).toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return next(new AppError('Invalid email or password', 401));
    }

    if (user.role === ROLES.WORKER) {
      return next(
        new AppError('Field workers must log in using the Worker Login portal with the shared access password', 403)
      );
    }
    if (user.role === ROLES.ADMIN) {
      return next(new AppError('Administrators must log in using the Admin Login portal', 403));
    }

    if (!user.isActive) {
      return next(new AppError('Account is deactivated. Contact administrator.', 403));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next(new AppError('Invalid email or password', 401));
    }

    const token = signAccessToken(user);
    attachAuthCookie(res, token);

    return res.json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

async function loginWorker(req, res, next) {
  try {
    const { email, password, workerAccessPassword } = req.body;

    if (!verifySharedSecret(workerAccessPassword, env.workerAccessPassword)) {
      return next(new AppError('Invalid shared worker access password', 403));
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || user.role !== ROLES.WORKER) {
      return next(new AppError('Invalid worker credentials', 401));
    }

    if (!user.isActive) {
      return next(new AppError('Worker account is deactivated. Contact administrator.', 403));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next(new AppError('Invalid worker credentials', 401));
    }

    const token = signAccessToken(user);
    attachAuthCookie(res, token);

    return res.json({
      success: true,
      message: 'Field worker logged in successfully',
      token,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

async function loginAdmin(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email).toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user || user.role !== ROLES.ADMIN) {
      return next(new AppError('Invalid administrator credentials', 401));
    }

    if (!user.isActive) {
      return next(new AppError('Administrator account is deactivated', 403));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next(new AppError('Invalid administrator credentials', 401));
    }

    const token = signAccessToken(user);
    attachAuthCookie(res, token);

    return res.json({
      success: true,
      message: 'Administrator logged in successfully',
      token,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

function logout(req, res) {
  const isProd = env.nodeEnv === 'production';
  res.clearCookie('cleancity_token', {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
  });

  return res.json({
    success: true,
    message: 'Logged out successfully',
  });
}

function getMe(req, res) {
  return res.json({
    success: true,
    user: req.user.toSafeJSON(),
  });
}

module.exports = {
  register,
  loginCitizen,
  loginWorker,
  loginAdmin,
  logout,
  getMe,
};
