'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');
const { failure } = require('../utils/response');

const BEARER = /^Bearer\s+(.+)$/i;

/** Verifies the JWT and attaches the current user to req.user. */
function authenticate(req, res, next) {
  const match = BEARER.exec(req.headers.authorization || '');
  if (!match) return failure(res, 401, 'Please log in to continue', 'UNAUTHORIZED');

  try {
    const payload = jwt.verify(match[1], config.jwt.secret);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.id);
    if (!user || !user.active) {
      return failure(res, 401, 'This account is no longer active. Please contact support.', 'UNAUTHORIZED');
    }
    req.user = user;
    return next();
  } catch (error) {
    const expired = error.name === 'TokenExpiredError';
    return failure(res, 401, expired ? 'Your session expired. Please log in again.' : 'Invalid session', 'UNAUTHORIZED');
  }
}

/** Role guard: authorize('doctor', 'admin') */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return failure(res, 401, 'Please log in to continue', 'UNAUTHORIZED');
    if (!roles.includes(req.user.role)) {
      return failure(res, 403, 'You do not have permission to do that', 'FORBIDDEN');
    }
    return next();
  };
}

/** Only approved doctors may use clinical endpoints. */
function requireApprovedDoctor(req, res, next) {
  const doctor = db.prepare('SELECT approved FROM doctors WHERE user_id = ?').get(req.user.id);
  if (!doctor) return failure(res, 403, 'Doctor profile not found', 'FORBIDDEN');
  if (!doctor.approved) {
    return failure(res, 403, 'Your doctor account is pending admin approval', 'DOCTOR_NOT_APPROVED');
  }
  return next();
}

module.exports = { authenticate, authorize, requireApprovedDoctor };
