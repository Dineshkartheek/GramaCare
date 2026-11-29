'use strict';

const path = require('path');
require('dotenv').config();

/**
 * Central configuration. Every environment variable has a safe development
 * default so the project runs with zero setup beyond `npm install`.
 */
module.exports = {
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwt: {
    secret: process.env.JWT_SECRET || 'gramacare-dev-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  dbPath: process.env.DB_PATH
    ? path.resolve(__dirname, '..', process.env.DB_PATH)
    : path.join(__dirname, '..', 'data', 'gramacare.db'),
};
