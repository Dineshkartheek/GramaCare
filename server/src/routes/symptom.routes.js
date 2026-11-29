'use strict';

const express = require('express');
const { getCatalog, checkValidation, checkSymptoms } = require('../controllers/symptom.controller');

const router = express.Router();

router.get('/catalog', getCatalog);
router.post('/check', checkValidation, checkSymptoms);

module.exports = router;
