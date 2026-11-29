'use strict';

const express = require('express');
const authRoutes = require('./auth.routes');
const doctorRoutes = require('./doctor.routes');
const appointmentRoutes = require('./appointment.routes');
const reportRoutes = require('./report.routes');
const prescriptionRoutes = require('./prescription.routes');
const symptomRoutes = require('./symptom.routes');
const statsRoutes = require('./stats.routes');
const adminRoutes = require('./admin.routes');

const router = express.Router();

// All API modules are mounted here: auth, doctors, appointments, reports,
// prescriptions, video rooms, the public symptom checker and admin tools.
router.use('/auth', authRoutes);
router.use('/doctors', doctorRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/reports', reportRoutes);
router.use('/prescriptions', prescriptionRoutes);
router.use('/symptom-check', symptomRoutes);
router.use('/stats', statsRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
