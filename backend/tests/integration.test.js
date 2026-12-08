const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { io: ioClient } = require('socket.io-client');

// Configure test environment before requiring app modules
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_cleancity_verification_suite_only';
process.env.WORKER_ACCESS_PASSWORD = 'TestWorkerSharedPassword!2026';
process.env.ADMIN_EMAIL = 'shaikmohammadshahid2006@gmail.com';
process.env.ADMIN_PASSWORD = 'TestAdminSeedPassword!2026';
process.env.STORAGE_DRIVER = 'local';
process.env.DELAYED_TASK_HOURS = '24';

const { app } = require('../src/app');
const { initializeSocketIO } = require('../src/sockets/socketHandler');
const { seedAdminAccount } = require('../src/services/adminSeedService');
const { uploadsDir } = require('../src/services/storageService');
const User = require('../src/models/User');
const Complaint = require('../src/models/Complaint');

// 1x1 valid PNG buffer
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

let mongod;
let httpServer;
let baseUrl;

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedAdminAccount();

  httpServer = http.createServer(app);
  initializeSocketIO(httpServer);
  await new Promise((resolve) => {
    httpServer.listen(0, '127.0.0.1', () => {
      const addr = httpServer.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  if (fs.existsSync(uploadsDir)) {
    fs.rmSync(uploadsDir, { recursive: true, force: true });
  }
});

function connectSocket(token) {
  return new Promise((resolve, reject) => {
    const socket = ioClient(baseUrl, {
      auth: { token },
      transports: ['websocket'],
    });
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', (err) => reject(err));
  });
}

test('Clean City End-to-End Security, Privacy, Workflow & Real-Time Messaging Suite', async () => {
  // 1. Admin seeding integrity
  const adminDoc = await User.findOne({ email: process.env.ADMIN_EMAIL }).select('+password');
  assert.ok(adminDoc, 'Admin account should be seeded');
  assert.equal(adminDoc.role, 'admin');
  assert.notEqual(adminDoc.password, process.env.ADMIN_PASSWORD, 'Admin password must be hashed');
  // Re-running seedAdminAccount should NOT overwrite existing admin password
  adminDoc.name = 'Custom Admin Name';
  await adminDoc.save();
  await seedAdminAccount();
  const adminAfterReseed = await User.findOne({ email: process.env.ADMIN_EMAIL });
  assert.equal(adminAfterReseed.name, 'Custom Admin Name');

  // 1b. CORS preflight & production Vercel origin allowed
  const corsRes = await request(httpServer)
    .options('/api/health')
    .set('Origin', 'https://cleancity-frontend-vert.vercel.app')
    .set('Access-Control-Request-Method', 'GET');
  assert.equal(corsRes.status, 204);
  assert.equal(
    corsRes.headers['access-control-allow-origin'],
    'https://cleancity-frontend-vert.vercel.app'
  );

  // 2. Unauthenticated API requests rejected
  const unauthRes = await request(httpServer).get('/api/complaints');
  assert.equal(unauthRes.status, 401);

  // 3. Public registration cannot create admin accounts
  const adminRegRes = await request(httpServer).post('/api/auth/register').send({
    name: 'Fake Admin',
    email: 'fakeadmin@example.com',
    phone: '9999999999',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    role: 'admin',
  });
  assert.ok([400, 403].includes(adminRegRes.status), 'Public registration must reject admin role');

  // 4. Citizen A and Citizen B register
  const citizenAReg = await request(httpServer).post('/api/auth/register').send({
    name: 'Citizen A',
    email: 'citizena@example.com',
    phone: '9876543210',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    role: 'citizen',
  });
  assert.equal(citizenAReg.status, 201);
  const citizenAToken = citizenAReg.body.token;
  assert.ok(citizenAToken);

  const citizenBReg = await request(httpServer).post('/api/auth/register').send({
    name: 'Citizen B',
    email: 'citizenb@example.com',
    phone: '9876543211',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    role: 'citizen',
  });
  assert.equal(citizenBReg.status, 201);
  const citizenBToken = citizenBReg.body.token;

  // Citizen cannot escalate role via profile update
  const escalateRes = await request(httpServer)
    .patch('/api/users/profile')
    .set('Authorization', `Bearer ${citizenAToken}`)
    .send({ role: 'admin', name: 'Citizen A' });
  assert.equal(escalateRes.status, 403);

  // 5. Worker registration requires valid WORKER_ACCESS_PASSWORD
  const badWorkerReg = await request(httpServer).post('/api/auth/register').send({
    name: 'Worker X',
    email: 'workerx@example.com',
    phone: '9000000001',
    password: 'WorkerPass123!',
    confirmPassword: 'WorkerPass123!',
    role: 'worker',
    workerAccessPassword: 'wrong-password',
  });
  assert.equal(badWorkerReg.status, 403);

  const workerXReg = await request(httpServer).post('/api/auth/register').send({
    name: 'Worker X',
    email: 'workerx@example.com',
    phone: '9000000001',
    password: 'WorkerPass123!',
    confirmPassword: 'WorkerPass123!',
    role: 'worker',
    workerAccessPassword: process.env.WORKER_ACCESS_PASSWORD,
  });
  assert.equal(workerXReg.status, 201);
  const workerXId = workerXReg.body.user.id;

  const workerYReg = await request(httpServer).post('/api/auth/register').send({
    name: 'Worker Y',
    email: 'workery@example.com',
    phone: '9000000002',
    password: 'WorkerPass123!',
    confirmPassword: 'WorkerPass123!',
    role: 'worker',
    workerAccessPassword: process.env.WORKER_ACCESS_PASSWORD,
  });
  assert.equal(workerYReg.status, 201);
  const workerYToken = workerYReg.body.token;

  // Worker cannot log in via citizen login or without shared worker password
  const workerCitizenLogin = await request(httpServer).post('/api/auth/login').send({
    email: 'workerx@example.com',
    password: 'WorkerPass123!',
  });
  assert.equal(workerCitizenLogin.status, 403);

  const workerBadSharedLogin = await request(httpServer).post('/api/auth/worker-login').send({
    email: 'workerx@example.com',
    password: 'WorkerPass123!',
    workerAccessPassword: 'wrong-shared-password',
  });
  assert.equal(workerBadSharedLogin.status, 403);

  const workerXLogin = await request(httpServer).post('/api/auth/worker-login').send({
    email: 'workerx@example.com',
    password: 'WorkerPass123!',
    workerAccessPassword: process.env.WORKER_ACCESS_PASSWORD,
  });
  assert.equal(workerXLogin.status, 200);
  const workerXToken = workerXLogin.body.token;

  // 6. Citizen A submits a complaint with photo & exact map location
  const createRes = await request(httpServer)
    .post('/api/complaints')
    .set('Authorization', `Bearer ${citizenAToken}`)
    .field('category', 'Overflowing garbage bins')
    .field('description', 'Main street corner bin has been overflowing since morning.')
    .field('latitude', '17.385044')
    .field('longitude', '78.486671')
    .field('address', 'MG Road Ward 4')
    .attach('complaintImage', TINY_PNG, { filename: 'bin.png', contentType: 'image/png' });

  assert.equal(createRes.status, 201);
  const complaintId = createRes.body.complaint._id;
  assert.equal(createRes.body.complaint.status, 'Pending Assignment');

  // Citizen A sees only their own complaints; Citizen B cannot see Citizen A's complaint
  const citizenAList = await request(httpServer)
    .get('/api/complaints')
    .set('Authorization', `Bearer ${citizenAToken}`);
  assert.equal(citizenAList.status, 200);
  assert.equal(citizenAList.body.complaints.length, 1);

  const citizenBList = await request(httpServer)
    .get('/api/complaints')
    .set('Authorization', `Bearer ${citizenBToken}`);
  assert.equal(citizenBList.status, 200);
  assert.equal(citizenBList.body.complaints.length, 0);

  const citizenBFetchA = await request(httpServer)
    .get(`/api/complaints/${complaintId}`)
    .set('Authorization', `Bearer ${citizenBToken}`);
  assert.equal(citizenBFetchA.status, 403);

  // Workers cannot see unassigned complaints
  const workerXUnassignedList = await request(httpServer)
    .get('/api/workers/tasks')
    .set('Authorization', `Bearer ${workerXToken}`);
  assert.equal(workerXUnassignedList.status, 200);
  assert.equal(workerXUnassignedList.body.tasks.length, 0);

  const workerXFetchUnassigned = await request(httpServer)
    .get(`/api/complaints/${complaintId}`)
    .set('Authorization', `Bearer ${workerXToken}`);
  assert.equal(workerXFetchUnassigned.status, 403);

  // 7. Admin logs in, monitors dashboard, and assigns complaint to Worker X
  const adminLogin = await request(httpServer).post('/api/auth/admin-login').send({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.body.token;
  assert.equal(adminLogin.body.user.password, undefined);

  const adminDashBefore = await request(httpServer)
    .get('/api/admin/dashboard')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(adminDashBefore.status, 200);
  assert.equal(adminDashBefore.body.stats.totalReports, 1);
  assert.equal(adminDashBefore.body.stats.pendingWork, 1);

  const assignRes = await request(httpServer)
    .post(`/api/admin/complaints/${complaintId}/assign`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ workerId: workerXId, note: 'Assigned to nearest sanitation crew.' });
  assert.equal(assignRes.status, 200);
  assert.equal(assignRes.body.complaint.status, 'Assigned');

  // Worker X sees the assigned task; Worker Y still cannot see it
  const workerXAssigned = await request(httpServer)
    .get('/api/workers/tasks')
    .set('Authorization', `Bearer ${workerXToken}`);
  assert.equal(workerXAssigned.body.tasks.length, 1);

  const workerYFetchX = await request(httpServer)
    .get(`/api/complaints/${complaintId}`)
    .set('Authorization', `Bearer ${workerYToken}`);
  assert.equal(workerYFetchX.status, 403);

  // 8. Private Real-Time Socket.IO Messaging & Strict Privacy Checks
  const citizenASocket = await connectSocket(citizenAToken);
  const workerXSocket = await connectSocket(workerXToken);
  const workerYSocket = await connectSocket(workerYToken);
  const adminSocket = await connectSocket(adminToken);

  try {
    // Citizen A and Worker X join complaint room
    const joinCitizen = await new Promise((resolve) =>
      citizenASocket.emit('conversation:join', { complaintId }, resolve)
    );
    assert.equal(joinCitizen.success, true);

    const joinWorkerX = await new Promise((resolve) =>
      workerXSocket.emit('conversation:join', { complaintId }, resolve)
    );
    assert.equal(joinWorkerX.success, true);

    // Worker Y and Admin are BLOCKED from joining private chat room
    const joinWorkerY = await new Promise((resolve) =>
      workerYSocket.emit('conversation:join', { complaintId }, resolve)
    );
    assert.equal(joinWorkerY.success, false);

    const joinAdmin = await new Promise((resolve) =>
      adminSocket.emit('conversation:join', { complaintId }, resolve)
    );
    assert.equal(joinAdmin.success, false);

    // Citizen A sends real-time message to Worker X
    const receivedByWorker = new Promise((resolve) => {
      workerXSocket.once('message:new', resolve);
    });

    const sendAck = await new Promise((resolve) =>
      citizenASocket.emit(
        'message:send',
        { complaintId, message: 'Bin is right behind the pharmacy gate.' },
        resolve
      )
    );
    assert.equal(sendAck.success, true);

    const deliveredMsg = await receivedByWorker;
    assert.equal(deliveredMsg.message, 'Bin is right behind the pharmacy gate.');

    // REST checks: Worker Y, Citizen B, and Admin are all rejected on /api/messages/:complaintId
    const workerYRead = await request(httpServer)
      .get(`/api/messages/${complaintId}`)
      .set('Authorization', `Bearer ${workerYToken}`);
    assert.equal(workerYRead.status, 403);

    const citizenBRead = await request(httpServer)
      .get(`/api/messages/${complaintId}`)
      .set('Authorization', `Bearer ${citizenBToken}`);
    assert.equal(citizenBRead.status, 403);

    const adminRead = await request(httpServer)
      .get(`/api/messages/${complaintId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminRead.status, 403);

    // Worker X reads messages -> marks Citizen A's message as read
    const workerXRead = await request(httpServer)
      .get(`/api/messages/${complaintId}`)
      .set('Authorization', `Bearer ${workerXToken}`);
    assert.equal(workerXRead.status, 200);
    assert.equal(workerXRead.body.messages.length, 1);
  } finally {
    citizenASocket.disconnect();
    workerXSocket.disconnect();
    workerYSocket.disconnect();
    adminSocket.disconnect();
  }

  // 9. Worker X updates status to In Progress & Completed with proof; Worker Y blocked
  const workerYMutate = await request(httpServer)
    .patch(`/api/complaints/${complaintId}/status`)
    .set('Authorization', `Bearer ${workerYToken}`)
    .send({ status: 'In Progress' });
  assert.equal(workerYMutate.status, 403);

  const inProgressRes = await request(httpServer)
    .patch(`/api/complaints/${complaintId}/status`)
    .set('Authorization', `Bearer ${workerXToken}`)
    .send({ status: 'In Progress', note: 'Arrived at site' });
  assert.equal(inProgressRes.status, 200);
  assert.equal(inProgressRes.body.complaint.status, 'In Progress');

  // Cannot complete without proof
  const completeNoProof = await request(httpServer)
    .patch(`/api/complaints/${complaintId}/status`)
    .set('Authorization', `Bearer ${workerXToken}`)
    .send({ status: 'Completed', completionNotes: 'Done' });
  assert.equal(completeNoProof.status, 400);

  // Complete with before & after proof
  const completeWithProof = await request(httpServer)
    .patch(`/api/complaints/${complaintId}/status`)
    .set('Authorization', `Bearer ${workerXToken}`)
    .field('status', 'Completed')
    .field('completionNotes', 'Cleared bin and sanitized surrounding pavement.')
    .attach('beforeImages', TINY_PNG, { filename: 'before.png', contentType: 'image/png' })
    .attach('afterImages', TINY_PNG, { filename: 'after.png', contentType: 'image/png' });
  assert.equal(completeWithProof.status, 200);
  assert.equal(completeWithProof.body.complaint.status, 'Completed');
  assert.equal(completeWithProof.body.complaint.completionImages.length, 2);

  // 10. Admin verifies completed complaint & checks delayed complaint detection
  const verifyRes = await request(httpServer)
    .patch(`/api/admin/complaints/${complaintId}/verify`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ note: 'Proof reviewed and approved.' });
  assert.equal(verifyRes.status, 200);
  assert.equal(verifyRes.body.complaint.status, 'Verified');

  // Create a delayed pending complaint and backdate updatedAt directly in MongoDB
  const delayedDoc = await Complaint.create({
    citizenId: citizenBReg.body.user.id,
    category: 'Drainage problems',
    description: 'Blocked stormwater drain near east avenue junction.',
    complaintImage: '/uploads/sample.png',
    location: { latitude: 17.39, longitude: 78.49, address: 'East Avenue' },
    status: 'Pending Assignment',
  });
  await Complaint.collection.updateOne(
    { _id: delayedDoc._id },
    { $set: { updatedAt: new Date(Date.now() - 72 * 60 * 60 * 1000) } }
  );

  const adminDashAfter = await request(httpServer)
    .get('/api/admin/dashboard')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(adminDashAfter.status, 200);
  assert.equal(adminDashAfter.body.stats.totalReports, 2);
  assert.equal(adminDashAfter.body.stats.completedWork, 1);
  assert.equal(adminDashAfter.body.stats.verifiedWork, 1);
  assert.equal(adminDashAfter.body.stats.delayedWork, 1);

  // Verify delayedOnly filter, activity logs, worker history, and notifications
  const delayedFilterRes = await request(httpServer)
    .get('/api/admin/complaints?delayedOnly=true')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(delayedFilterRes.status, 200);
  assert.equal(delayedFilterRes.body.complaints.length, 1);
  assert.equal(delayedFilterRes.body.complaints[0].isDelayed, true);

  const activityRes = await request(httpServer)
    .get(`/api/activity/${complaintId}`)
    .set('Authorization', `Bearer ${citizenAToken}`);
  assert.equal(activityRes.status, 200);
  assert.ok(activityRes.body.logs.length >= 5, 'Full status change audit trail should be recorded');

  const workerHistoryRes = await request(httpServer)
    .get('/api/workers/tasks?scope=history')
    .set('Authorization', `Bearer ${workerXToken}`);
  assert.equal(workerHistoryRes.status, 200);
  assert.equal(workerHistoryRes.body.tasks.length, 1);

  const citizenNotifsRes = await request(httpServer)
    .get('/api/notifications')
    .set('Authorization', `Bearer ${citizenAToken}`);
  assert.equal(citizenNotifsRes.status, 200);
  assert.ok(citizenNotifsRes.body.notifications.length >= 3);
});
