const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
      issuer: 'cleancity-api',
    }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret, {
    issuer: 'cleancity-api',
  });
}

module.exports = { signAccessToken, verifyAccessToken };
