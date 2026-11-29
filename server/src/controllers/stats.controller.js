'use strict';

const db = require('../db');
const { success } = require('../utils/response');

/** Public, non-sensitive counts shown on the landing page. */
function getPublicStats(req, res) {
  const doctors = db.prepare('SELECT COUNT(*) AS count FROM doctors WHERE approved = 1').get().count;
  const patients = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'patient' AND active = 1").get().count;
  const consultations = db.prepare("SELECT COUNT(*) AS count FROM appointments WHERE status IN ('confirmed', 'completed')").get().count;
  const villages = db.prepare("SELECT COUNT(DISTINCT village) AS count FROM users WHERE village IS NOT NULL AND village <> ''").get().count;

  return success(res, { doctors, patients, consultations, villages }, 'OK');
}

module.exports = { getPublicStats };
