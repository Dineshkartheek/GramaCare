'use strict';

const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const {
  getStats,
  listDoctors,
  approvalValidation,
  updateApproval,
  listUsers,
  activeValidation,
  updateUserActive,
} = require('../controllers/admin.controller');

const router = express.Router();

// Every admin endpoint requires a verified admin JWT.
router.use(authenticate, authorize('admin'));

router.get('/stats', getStats);
router.get('/doctors', listDoctors);
router.patch('/doctors/:id/approval', approvalValidation, updateApproval);
router.get('/users', listUsers);
router.patch('/users/:id/active', activeValidation, updateUserActive);

module.exports = router;
