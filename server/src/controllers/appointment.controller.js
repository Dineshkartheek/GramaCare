'use strict';

const { randomUUID } = require('crypto');
const db = require('../db');
const { success, failure } = require('../utils/response');
const { validate, rules } = require('../utils/validate');
const { APPOINTMENT_STATUSES, MAX_BOOKING_DAYS } = require('../constants');
const {
  isValidDate,
  isValidTime,
  todayString,
  addDays,
  dayOfWeek,
  isSlotInWindow,
  hasSlotPassed,
} = require('../utils/dates');

const APPOINTMENT_SELECT = `
  SELECT a.*,
         patient.name AS patient_name, patient.phone AS patient_phone,
         patient.village AS patient_village, patient.district AS patient_district,
         doctor_user.name AS doctor_name, doctor.specialization AS specialization,
         doctor_user.village AS doctor_village, doctor_user.district AS doctor_district
  FROM appointments a
  JOIN users patient ON patient.id = a.patient_id
  JOIN doctors doctor ON doctor.id = a.doctor_id
  JOIN users doctor_user ON doctor_user.id = doctor.user_id
`;

function serialize(row) {
  return {
    id: row.id,
    patientId: row.patient_id,
    doctorId: row.doctor_id,
    date: row.date,
    timeSlot: row.time_slot,
    status: row.status,
    jitsiRoomId: row.jitsi_room_id,
    notes: row.notes,
    createdAt: row.created_at,
    patient: {
      id: row.patient_id,
      name: row.patient_name,
      phone: row.patient_phone,
      village: row.patient_village,
      district: row.patient_district,
    },
    doctor: {
      id: row.doctor_id,
      name: row.doctor_name,
      specialization: row.specialization,
      village: row.doctor_village,
      district: row.doctor_district,
    },
  };
}

const bookingValidation = validate({
  doctorId: [rules.required('Doctor'), rules.integer(1, 1000000, 'Doctor')],
  date: [
    rules.required('Date'),
    (value) => (isValidDate(value) ? null : 'Enter a valid date in YYYY-MM-DD format'),
    (value) => {
      if (!isValidDate(value)) return null;
      if (value < todayString() || value > addDays(todayString(), MAX_BOOKING_DAYS)) {
        return `Choose a date within the next ${MAX_BOOKING_DAYS} days`;
      }
      return null;
    },
  ],
  timeSlot: [rules.required('Time slot'), (value) => (isValidTime(value) ? null : 'Choose a valid time slot')],
  notes: [rules.max(500, 'Notes')],
});

/** Patient books a slot. The DB partial unique index is the final double-booking guard. */
function bookAppointment(req, res) {
  const { doctorId, date, timeSlot } = req.body;

  const doctor = db
    .prepare('SELECT d.id FROM doctors d JOIN users u ON u.id = d.user_id WHERE d.id = ? AND d.approved = 1 AND u.active = 1')
    .get(doctorId);
  if (!doctor) return failure(res, 404, 'Doctor not available for booking', 'DOCTOR_NOT_FOUND');

  // A slot must be inside one of the doctor's published weekly windows.
  const windows = db
    .prepare('SELECT start_time, end_time FROM availability WHERE doctor_id = ? AND day_of_week = ?')
    .all(doctor.id, dayOfWeek(date));
  const withinAvailability = windows.some((window) => isSlotInWindow(timeSlot, window.start_time, window.end_time));
  if (!withinAvailability) {
    return failure(res, 422, 'This doctor is not available at that time', 'SLOT_NOT_AVAILABLE');
  }
  if (date === todayString() && hasSlotPassed(date, timeSlot)) {
    return failure(res, 422, 'That time has already passed. Please choose a later slot.', 'SLOT_PASSED');
  }

  const taken = db
    .prepare("SELECT id FROM appointments WHERE doctor_id = ? AND date = ? AND time_slot = ? AND status <> 'cancelled'")
    .get(doctor.id, date, timeSlot);
  if (taken) {
    return failure(res, 409, 'Someone just booked this slot. Please choose another time.', 'SLOT_TAKEN');
  }

  try {
    const info = db.prepare(`
      INSERT INTO appointments (patient_id, doctor_id, date, time_slot, status, jitsi_room_id, notes)
      VALUES (?, ?, ?, ?, 'pending', ?, ?)
    `).run(
      req.user.id,
      doctor.id,
      date,
      timeSlot,
      `GramaCare-${randomUUID()}`,
      req.body.notes ? String(req.body.notes).trim() : null,
    );

    const appointment = db.prepare(`${APPOINTMENT_SELECT} WHERE a.id = ?`).get(Number(info.lastInsertRowid));
    return success(res, { appointment: serialize(appointment) }, 'Appointment requested successfully', 201);
  } catch (error) {
    if (String(error.code).startsWith('SQLITE_CONSTRAINT')) {
      return failure(res, 409, 'Someone just booked this slot. Please choose another time.', 'SLOT_TAKEN');
    }
    throw error;
  }
}

const listValidation = validate({
  status: [(value) => (!value || APPOINTMENT_STATUSES.includes(value) ? null : 'Invalid status filter')],
});

function listAppointments(req, res) {
  const where = [];
  const params = [];

  if (req.user.role === 'patient') {
    where.push('a.patient_id = ?');
    params.push(req.user.id);
  } else if (req.user.role === 'doctor') {
    where.push('a.doctor_id = (SELECT id FROM doctors WHERE user_id = ?)');
    params.push(req.user.id);
  } else {
    return failure(res, 403, 'This list is only available to patients and doctors', 'FORBIDDEN');
  }

  if (req.query.status) {
    where.push('a.status = ?');
    params.push(req.query.status);
  }

  const appointments = db
    .prepare(`${APPOINTMENT_SELECT} WHERE ${where.join(' AND ')} ORDER BY a.date DESC, a.time_slot DESC`)
    .all(...params)
    .map(serialize);

  return success(res, { appointments }, 'OK');
}

const idValidation = validate({
  id: [rules.required('Appointment id'), rules.integer(1, 1000000, 'Appointment id')],
});

function findForUser(id, user) {
  const row = db.prepare(`${APPOINTMENT_SELECT} WHERE a.id = ?`).get(id);
  if (!row) return { error: 'Appointment not found' };

  const isOwner =
    (user.role === 'patient' && row.patient_id === user.id) ||
    (user.role === 'doctor' && db.prepare('SELECT 1 FROM doctors WHERE id = ? AND user_id = ?').get(row.doctor_id, user.id));

  if (!isOwner && user.role !== 'admin') return { error: 'You do not have access to this appointment' };
  return { appointment: row };
}

function getAppointment(req, res) {
  const { appointment, error } = findForUser(req.params.id, req.user);
  if (error) return failure(res, error === 'Appointment not found' ? 404 : 403, error, 'FORBIDDEN');
  return success(res, { appointment: serialize(appointment) }, 'OK');
}

const statusValidation = validate({
  status: [rules.required('Status'), rules.oneOf(APPOINTMENT_STATUSES, 'Status')],
});

/** Doctor confirms/declines/completes; patient can only cancel. */
function updateStatus(req, res) {
  const { appointment, error } = findForUser(req.params.id, req.user);
  if (error) return failure(res, error === 'Appointment not found' ? 404 : 403, error, 'FORBIDDEN');

  const next = req.body.status;
  const current = appointment.status;

  if (current === 'cancelled' || current === 'completed') {
    return failure(res, 409, 'This appointment is already closed', 'APPOINTMENT_CLOSED');
  }

  if (req.user.role === 'patient' && next !== 'cancelled') {
    return failure(res, 403, 'Only a doctor can confirm or complete an appointment', 'FORBIDDEN');
  }
  if (next === 'confirmed' && current !== 'pending') {
    return failure(res, 409, 'Only pending appointments can be confirmed', 'INVALID_TRANSITION');
  }
  if (next === 'completed' && current !== 'confirmed') {
    return failure(res, 409, 'Only confirmed appointments can be completed', 'INVALID_TRANSITION');
  }

  db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(next, appointment.id);
  const updated = db.prepare(`${APPOINTMENT_SELECT} WHERE a.id = ?`).get(appointment.id);
  return success(res, { appointment: serialize(updated) }, `Appointment ${next}`);
}

module.exports = {
  bookAppointment,
  bookingValidation,
  listAppointments,
  listValidation,
  getAppointment,
  idValidation,
  updateStatus,
  statusValidation,
  serialize,
};
