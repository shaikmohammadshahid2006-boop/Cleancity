const dns = require('dns');
const mongoose = require('mongoose');
const { env } = require('./env');

async function connectDB(uriOverride) {
  const uri = uriOverride || env.mongoUri;
  if (!uri) {
    throw new Error('MONGODB_URI is not configured.');
  }

  mongoose.set('strictQuery', true);

  const options = {
    autoIndex: true,
    serverSelectionTimeoutMS: 10000,
  };

  try {
    await mongoose.connect(uri, options);
  } catch (error) {
    const isSrvLookupIssue =
      uri.startsWith('mongodb+srv://') &&
      /querySrv\s+(ECONNREFUSED|ETIMEOUT|ENOTFOUND)/i.test(error.message);

    if (!isSrvLookupIssue) {
      throw error;
    }

    // Some Windows local DNS resolvers reject c-ares SRV lookups; retry with public DNS.
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    await mongoose.connect(uri, options);
  }

  return mongoose.connection;
}

module.exports = { connectDB };
