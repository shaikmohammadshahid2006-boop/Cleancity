const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');
const { validateRequest } = require('../middleware/validate');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate, requireRole(ROLES.ADMIN));

router.get('/dashboard', adminController.getMonitoringDashboard);
router.get('/complaints', adminController.getAdminComplaints);
router.get('/workers', adminController.getWorkersActivity);

router.post(
  '/complaints/:id/assign',
  [
    body('workerId').isMongoId().withMessage('Valid workerId is required'),
    body('note').optional().trim().isLength({ max: 1000 }),
  ],
  validateRequest,
  adminController.assignWorkerToComplaint
);

router.patch(
  '/complaints/:id/verify',
  [body('note').optional().trim().isLength({ max: 1000 })],
  validateRequest,
  adminController.verifyCompletedComplaint
);

router.patch('/workers/:id/status', adminController.toggleWorkerActive);

module.exports = router;
