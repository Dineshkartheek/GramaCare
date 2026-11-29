'use strict';

const db = require('../db');
const { success, failure } = require('../utils/response');
const { validate, rules } = require('../utils/validate');

const count = (sql, ...params) => db.prepare(sql).get(...params).count;

/** Platform overview for the admin dashboard. */
function getStats(req, res) {
  const users = {
    total: count('SELECT COUNT(*) AS count FROM users'),
    patients: count("SELECT COUNT(*) AS count FROM users WHERE role = 'patient'"),
    doctors: count("SELECT COUNT(*) AS count FROM users WHERE role = 'doctor'"),
    admins: count("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'"),
    inactive: count('SELECT COUNT(*) AS count FROM users WHERE active = 0'),
  };
  const doctors = {
    approved: count('SELECT COUNT(*) AS count FROM doctors WHERE approved = 1'),
    pending: count('SELECT COUNT(*) AS count FROM doctors WHERE approved = 0'),
  };
  const appointments = { total: count('SELECT COUNT(*) AS count FROM appointments') };
  for (const status of ['pending', 'confirmed', 'completed', 'cancelled']) {
    appointments[status] = count('SELECT COUNT(*) AS count FROM appointments WHERE status = ?', status);
  }

  const recentUsers = db
    .prepare(`SELECT id, name, role, phone, village, created_at FROM users ORDER BY id DESC LIMIT 5`)
    .all()
    .map((user) => ({ ...user, createdAt: user.created_at }));

  return success(res, {
    users,
    doctors,
    appointments,
    reports: count('SELECT COUNT(*) AS count FROM reports'),
    prescriptions: count('SELECT COUNT(*) AS count FROM prescriptions'),
    recentUsers,
  }, 'OK');
}

/** Doctor queue with the account details an admin needs to decide. */
function listDoctors(req, res) {
  const status = req.query.status === 'approved' || req.query.status === 'pending' ? req.query.status : 'all';
  const where = status === 'all' ? '' : `WHERE d.approved = ${status === 'approved' ? 1 : 0}`;
  const rows = db
    .prepare(`
      SELECT d.id AS doctorId, d.specialization, d.experience_years AS experienceYears, d.languages, d.bio,
             d.approved, d.created_at AS requestedAt,
             u.id AS userId, u.name, u.phone, u.email, u.village, u.district, u.active,
             (SELECT COUNT(*) FROM appointments a WHERE a.doctor_id = d.id) AS appointmentCount,
             (SELECT COUNT(*) FROM availability av WHERE av.doctor_id = d.id) AS availabilityCount
      FROM doctors d JOIN users u ON u.id = d.user_id
      ${where}
      ORDER BY d.approved ASC, d.id DESC
    `)
    .all()
    .map((row) => ({
      ...row,
      experienceYears: row.experienceYears,
      approved: Boolean(row.approved),
      active: Boolean(row.active),
      requestedAt: row.requestedAt,
    }));

  return success(res, { doctors: rows }, 'OK');
}

const approvalValidation = validate({
  approved: [
    rules.required('Approval status'),
    (value) =>
      value === true || value === false || value === 'true' || value === 'false' || value === 1 || value === 0
        ? null
        : 'Approval status must be true or false',
  ],
});

function updateApproval(req, res) {
  const doctor = db
    .prepare('SELECT d.id, d.approved, u.name FROM doctors d JOIN users u ON u.id = d.user_id WHERE d.id = ?')
    .get(req.params.id);
  if (!doctor) return failure(res, 404, 'Doctor profile not found', 'NOT_FOUND');

  const raw = req.body.approved;
  const approved = raw === true || raw === 'true' || raw === 1 || raw === '1' ? 1 : 0;

  if (doctor.approved !== approved) {
    db.prepare('UPDATE doctors SET approved = ? WHERE id = ?').run(approved, doctor.id);
  }

  return success(
    res,
    { doctorId: doctor.id, approved: Boolean(approved) },
    approved ? `${doctor.name} can now consult patients` : `${doctor.name}'s approval was revoked`,
  );
}

/** User directory for account control, never including password hashes. */
function listUsers(req, res) {
  const role = ['patient', 'doctor', 'admin'].includes(req.query.role) ? req.query.role : null;
  const rows = db
    .prepare(`
      SELECT u.id, u.name, u.phone, u.email, u.role, u.village, u.district, u.active, u.created_at,
             d.id AS doctorId, d.approved AS doctorApproved
      FROM users u LEFT JOIN doctors d ON d.user_id = u.id
      ${role ? 'WHERE u.role = ?' : ''}
      ORDER BY u.id DESC LIMIT 200
    `)
    .all(...(role ? [role] : []))
    .map((user) => ({
      ...user,
      active: Boolean(user.active),
      doctorApproved: user.doctorApproved == null ? null : Boolean(user.doctorApproved),
      createdAt: user.created_at,
    }));

  return success(res, { users: rows }, 'OK');
}

const activeValidation = validate({
  active: [
    rules.required('Account status'),
    (value) =>
      value === true || value === false || value === 'true' || value === 'false' || value === 1 || value === 0
        ? null
        : 'Account status must be true or false',
  ],
});

function updateUserActive(req, res) {
  const targetId = Number(req.params.id);
  const target = db.prepare('SELECT id, name, role, active FROM users WHERE id = ?').get(targetId);
  if (!target) return failure(res, 404, 'Account not found', 'NOT_FOUND');

  if (targetId === req.user.id) {
    return failure(res, 400, 'You cannot change your own account status', 'SELF_CHANGE_FORBIDDEN');
  }

  const raw = req.body.active;
  const active = raw === true || raw === 'true' || raw === 1 || raw === '1' ? 1 : 0;

  // Keep at least one active administrator so the platform can always be managed.
  if (!active && target.role === 'admin' && target.active) {
    const otherAdmins = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND active = 1 AND id <> ?").get(targetId).count;
    if (otherAdmins === 0) {
      return failure(res, 400, 'At least one active admin must remain', 'LAST_ADMIN_FORBIDDEN');
    }
  }

  if (target.active !== active) db.prepare('UPDATE users SET active = ? WHERE id = ?').run(active, targetId);
  return success(res, { userId: targetId, active: Boolean(active) }, active ? `${target.name} can log in again` : `${target.name} was deactivated`);
}

module.exports = { getStats, listDoctors, approvalValidation, updateApproval, listUsers, activeValidation, updateUserActive };
