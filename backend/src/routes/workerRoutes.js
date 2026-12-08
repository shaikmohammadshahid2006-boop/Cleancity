const express = require('express');
const { body } = require('express-validator');
const workerController = require('../controllers/workerController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');
const { upload } = require('../middleware/upload');
const { validateRequest } = require('../middleware/validate');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate, requireRole(ROLES.WORKER));

router.get('/dashboard', workerController.getWorkerDashboard);
router.get('/tasks', workerController.getAssignedTasks);

router.post(
  '/tasks/:id/proof',
  upload.fields([
    { name: 'beforeImages', maxCount: 2 },
    { name: 'afterImages', maxCount: 2 },
    { name: 'proofImages', maxCount: 4 },
  ]),
  [body('completionNotes').optional().trim().isLength({ max: 2000 })],
  validateRequest,
  workerController.uploadCompletionProof
);

module.exports = router;
