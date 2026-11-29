'use strict';

const db = require('../db');
const { success, failure } = require('../utils/response');
const { validate, rules } = require('../utils/validate');
const { SPECIALIZATIONS } = require('../constants');
const {
  isValidDate,
  isValidTime,
  todayString,
  addDays,
  dayOfWeek,
  generateSlots,
  hasSlotPassed,
  toMinutes,
} = require('../utils/dates');

function serializeDoctor(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    specialization: row.specialization,
    experienceYears: row.experience_years,
    languages: row.languages,
    bio: row.bio,
    consultationHours: row.consultation_hours,
    village: row.village,
    district: row.district,
    approved: Boolean(row.approved),
  };
}

const DOCTOR_SELECT = `
  SELECT d.*, u.name, u.village, u.district, u.active
  FROM doctors d JOIN users u ON u.id = d.user_id
`;

function listDoctors(req, res) {
  const { specialization, language, search } = req.query;
  const where = ['d.approved = 1', 'u.active = 1'];
  const params = [];

  if (specialization) {
    where.push('d.specialization = ?');
    params.push(specialization);
  }
  if (language) {
    where.push('(d.languages LIKE ? OR u.language = ?)');
    params.push(`%${language}%`, language);
  }
  if (search) {
    const term = `%${String(search).trim()}%`;
    where.push('(u.name LIKE ? OR d.specialization LIKE ? OR u.district LIKE ? OR u.village LIKE ?)');
    params.push(term, term, term, term);
  }

  const doctors = db
    .prepare(`${DOCTOR_SELECT} WHERE ${where.join(' AND ')} ORDER BY d.experience_years DESC, u.name ASC`)
    .all(...params)
    .map(serializeDoctor);

  return success(res, { doctors }, 'OK');
}

const doctorIdValidation = validate({
  id: [rules.required('Doctor id'), rules.integer(1, 1000000, 'Doctor id')],
});

function getDoctor(req, res) {
  const doctor = db
    .prepare(`${DOCTOR_SELECT} WHERE d.id = ? AND d.approved = 1 AND u.active = 1`)
    .get(req.params.id);
  if (!doctor) return failure(res, 404, 'Doctor not found', 'DOCTOR_NOT_FOUND');

  const availability = db
    .prepare('SELECT id, day_of_week, start_time, end_time FROM availability WHERE doctor_id = ? ORDER BY day_of_week, start_time')
    .all(doctor.id)
    .map((slot) => ({ id: slot.id, dayOfWeek: slot.day_of_week, startTime: slot.start_time, endTime: slot.end_time }));

  return success(res, { doctor: { ...serializeDoctor(doctor), availability } }, 'OK');
}

function getSpecializations(req, res) {
  return success(res, { specializations: SPECIALIZATIONS }, 'OK');
}

/** Available (and already-taken) 30-minute slots for a given date. */
const slotsValidation = validate({
  id: [rules.required('Doctor id'), rules.integer(1, 1000000, 'Doctor id')],
  date: [
    rules.required('Date'),
    (value) => (isValidDate(value) ? null : 'Enter a valid date in YYYY-MM-DD format'),
    (value) => {
      if (!isValidDate(value)) return null;
      if (value < todayString() || value > addDays(todayString(), 90)) return 'Choose a date within the next 90 days';
      return null;
    },
  ],
});

function getSlots(req, res) {
  const doctor = db.prepare('SELECT id FROM doctors WHERE id = ? AND approved = 1').get(req.params.id);
  if (!doctor) return failure(res, 404, 'Doctor not found', 'DOCTOR_NOT_FOUND');

  const windows = db
    .prepare('SELECT start_time, end_time FROM availability WHERE doctor_id = ? AND day_of_week = ?')
    .all(doctor.id, dayOfWeek(req.query.date));

  const booked = new Set(
    db
      .prepare("SELECT time_slot FROM appointments WHERE doctor_id = ? AND date = ? AND status <> 'cancelled'")
      .all(doctor.id, req.query.date)
      .map((row) => row.time_slot),
  );

  const seen = new Set();
  const slots = [];
  for (const window of windows) {
    for (const time of generateSlots(window.start_time, window.end_time)) {
      if (seen.has(time)) continue; // overlapping windows must not duplicate a slot
      seen.add(time);
      slots.push({
        time,
        available: !booked.has(time) && !(req.query.date === todayString() && hasSlotPassed(req.query.date, time)),
      });
    }
  }
  slots.sort((a, b) => toMinutes(a.time) - toMinutes(b.time));

  return success(res, { date: req.query.date, slots }, 'OK');
}

/** Doctor's own weekly availability (used by the availability editor). */
function getMyAvailability(req, res) {
  const doctor = db.prepare('SELECT id FROM doctors WHERE user_id = ?').get(req.user.id);
  if (!doctor) return failure(res, 404, 'Doctor profile not found', 'DOCTOR_NOT_FOUND');

  const availability = db
    .prepare('SELECT id, day_of_week, start_time, end_time FROM availability WHERE doctor_id = ? ORDER BY day_of_week, start_time')
    .all(doctor.id)
    .map((slot) => ({ id: slot.id, dayOfWeek: slot.day_of_week, startTime: slot.start_time, endTime: slot.end_time }));

  return success(res, { availability }, 'OK');
}

const saveValidation = validate({
  slots: [
    (value) => (Array.isArray(value) ? null : 'Slots must be a list'),
    (value) => (Array.isArray(value) && value.length > 21 ? 'Too many slots (maximum 21)' : null),
  ],
});

/** Replaces all weekly slots atomically so partial saves are impossible. */
function saveAvailability(req, res) {
  const doctor = db.prepare('SELECT id FROM doctors WHERE user_id = ?').get(req.user.id);
  if (!doctor) return failure(res, 404, 'Doctor profile not found', 'DOCTOR_NOT_FOUND');

  const rows = [];
  const perDay = new Map();

  for (const [index, slot] of req.body.slots.entries()) {
    const { dayOfWeek, startTime, endTime } = slot || {};
    if (!Number.isInteger(dayOfWeek) && !/^\d+$/.test(String(dayOfWeek))) {
      return failure(res, 422, 'Invalid availability slot', 'VALIDATION_ERROR', [{ field: `slots.${index}.dayOfWeek`, message: 'Choose a valid day' }]);
    }
    const day = Number(dayOfWeek);
    if (day < 0 || day > 6) {
      return failure(res, 422, 'Invalid availability slot', 'VALIDATION_ERROR', [{ field: `slots.${index}.dayOfWeek`, message: 'Choose a day from Sunday to Saturday' }]);
    }
    if (!isValidTime(startTime) || !isValidTime(endTime) || toMinutes(startTime) >= toMinutes(endTime)) {
      return failure(res, 422, 'Invalid availability slot', 'VALIDATION_ERROR', [{ field: `slots.${index}.startTime`, message: 'End time must be after start time' }]);
    }

    const existing = perDay.get(day) || [];
    const overlaps = existing.some(
      (row) => toMinutes(startTime) < toMinutes(row.endTime) && toMinutes(row.startTime) < toMinutes(endTime),
    );
    if (overlaps) {
      return failure(res, 422, 'Invalid availability slot', 'VALIDATION_ERROR', [{ field: `slots.${index}.startTime`, message: 'Slots for the same day must not overlap' }]);
    }
    existing.push({ startTime, endTime });
    perDay.set(day, existing);
    rows.push([doctor.id, day, startTime, endTime]);
  }

  const removeAll = db.prepare('DELETE FROM availability WHERE doctor_id = ?');
  const addSlot = db.prepare('INSERT INTO availability (doctor_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)');
  db.transaction(() => {
    removeAll.run(doctor.id);
    rows.forEach((row) => addSlot.run(...row));
  })();

  return success(res, { availability: rows.map(([doctorId, day, start, end]) => ({ dayOfWeek: day, startTime: start, endTime: end })) }, 'Availability saved');
}

module.exports = {
  listDoctors,
  getDoctor,
  doctorIdValidation,
  getSpecializations,
  getSlots,
  slotsValidation,
  getMyAvailability,
  saveAvailability,
  saveValidation,
};
