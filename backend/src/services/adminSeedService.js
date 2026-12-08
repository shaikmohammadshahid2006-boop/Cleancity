const User = require('../models/User');
const { env } = require('../config/env');
const { ROLES } = require('../config/constants');

async function seedAdminAccount() {
  if (!env.adminEmail || !env.adminPassword) {
    return null;
  }

  const existingAdmin = await User.findOne({
    $or: [{ email: env.adminEmail }, { role: ROLES.ADMIN }],
  });

  // Never overwrite an existing admin account or password on restart.
  if (existingAdmin) {
    return existingAdmin;
  }

  const adminUser = await User.create({
    name: 'Clean City Administrator',
    email: env.adminEmail,
    phone: '0000000000',
    password: env.adminPassword,
    role: ROLES.ADMIN,
    isActive: true,
  });

  return adminUser;
}

module.exports = { seedAdminAccount };
