const http = require('http');
const { env, validateRequiredEnv } = require('./config/env');
const { connectDB } = require('./config/db');
const { seedAdminAccount } = require('./services/adminSeedService');
const { app } = require('./app');
const { initializeSocketIO } = require('./sockets/socketHandler');

async function startServer() {
  try {
    validateRequiredEnv();
    await connectDB();
    await seedAdminAccount();

    const server = http.createServer(app);
    initializeSocketIO(server);

    server.listen(env.port, () => {
      console.log(`Clean City API listening on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start Clean City server:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { startServer };
