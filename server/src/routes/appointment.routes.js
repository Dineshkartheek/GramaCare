'use strict';

const express = require('express');
const {
  bookAppointment,
  bookingValidation,
  listAppointments,
  listValidation,
  getAppointment,
  idValidation,
  updateStatus,
  statusValidation,
} = require('../controllers/appointment.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { getRoom } = require('../controllers/video.controller');

const router = express.Router();
router.use(authenticate);

router.post('/', authorize('patient'), bookingValidation, bookAppointment);
router.get('/', listValidation, listAppointments);
router.get('/:id', idValidation, getAppointment);
router.get('/:id/room', authorize('patient', 'doctor'), idValidation, getRoom);
router.patch('/:id/status', authorize('patient', 'doctor'), idValidation, statusValidation, updateStatus);

module.exports = router;
