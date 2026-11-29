'use strict';

const express = require('express');
const { getPublicStats } = require('../controllers/stats.controller');

const router = express.Router();

// Public aggregate counts for the landing page — no personal data.
router.get('/', getPublicStats);

module.exports = router;
