'use strict';

const express = require('express');
const {
  listDoctors,
  getDoctor,
  doctorIdValidation,
  getSpecializations,
  getSlots,
  slotsValidation,
  getMyAvailability,
  saveAvailability,
  saveValidation,
} = require('../controllers/doctor.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/specializations', getSpecializations);
router.get('/', listDoctors);

// Doctor-only availability editor (declared before /:id routes).
router.get('/me/availability', authenticate, authorize('doctor'), getMyAvailability);
router.put('/me/availability', authenticate, authorize('doctor'), saveValidation, saveAvailability);

router.get('/:id', doctorIdValidation, getDoctor);
router.get('/:id/slots', slotsValidation, getSlots);

module.exports = router;
