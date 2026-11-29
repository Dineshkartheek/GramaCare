'use strict';

const express = require('express');
const {
  uploadReport,
  uploadValidation,
  listReports,
  getReport,
  downloadReport,
  deleteReport,
  idValidation,
} = require('../controllers/report.controller');
const { upload } = require('../middleware/upload');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.post('/', authorize('patient'), upload.single('report'), uploadValidation, uploadReport);
router.get('/', listReports);
router.get('/:id', idValidation, getReport);
router.get('/:id/file', idValidation, downloadReport);
router.delete('/:id', authorize('patient'), idValidation, deleteReport);

module.exports = router;
