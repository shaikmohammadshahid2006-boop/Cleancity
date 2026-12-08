const User = require('../models/User');
const { verifyAccessToken } = require('../utils/jwt');
const AppError = require('../utils/AppError');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.headers.cookie) {
    const cookies = req.headers.cookie.split(';');
    for (const cookie of cookies) {
      const [key, ...rest] = cookie.trim().split('=');
      if (key === 'cleancity_token') {
        return decodeURIComponent(rest.join('='));
      }
    }
  }
  return null;
}

async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new AppError('Authentication required', 401));
    }

    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);

    if (!user) {
      return next(new AppError('Invalid authentication credentials', 401));
    }
    if (!user.isActive) {
      return next(new AppError('Account is deactivated. Contact administrator.', 403));
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(new AppError('Invalid or expired authentication token', 401));
  }
}

module.exports = { authenticate, extractToken };
