'use strict';

const express = require('express');
const {
  createPrescription,
  prescriptionValidation,
  appointmentIdValidation,
  updatePrescription,
  listPrescriptions,
  getPrescription,
  downloadPdf,
  idValidation,
} = require('../controllers/prescription.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.post('/', authorize('doctor'), appointmentIdValidation, prescriptionValidation, createPrescription);
router.put('/:id', authorize('doctor'), idValidation, prescriptionValidation, updatePrescription);
router.get('/', listPrescriptions);
router.get('/:id/pdf', idValidation, downloadPdf);
router.get('/:id', idValidation, getPrescription);

module.exports = router;
