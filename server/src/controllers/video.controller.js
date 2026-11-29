'use strict';

const db = require('../db');
const { success, failure } = require('../utils/response');
const { serialize: serializeAppointment } = require('./appointment.controller');

/**
 * Everything the consultation room needs: room name, participant details and
 * the patient's reports that may be relevant during the call.
 */
function getRoom(req, res) {
  const row = db.prepare(`
    SELECT a.*, d.user_id AS doctor_user_id
    FROM appointments a JOIN doctors d ON d.id = a.doctor_id
    WHERE a.id = ?
  `).get(req.params.id);

  if (!row) return failure(res, 404, 'Appointment not found', 'APPOINTMENT_NOT_FOUND');

  const isPatient = req.user.role === 'patient' && row.patient_id === req.user.id;
  const isDoctor = req.user.role === 'doctor' && row.doctor_user_id === req.user.id;
  if (!isPatient && !isDoctor) return failure(res, 403, 'You do not have access to this consultation', 'FORBIDDEN');
  if (!['confirmed', 'completed'].includes(row.status)) {
    return failure(res, 409, 'The consultation opens once the doctor confirms the appointment', 'NOT_CONFIRMED');
  }

  const appointment = db.prepare(`
    SELECT a.*,
           patient.name AS patient_name, patient.phone AS patient_phone,
           patient.village AS patient_village, patient.district AS patient_district,
           doctor_user.name AS doctor_name, doctor.specialization AS specialization,
           doctor_user.village AS doctor_village, doctor_user.district AS doctor_district
    FROM appointments a
    JOIN users patient ON patient.id = a.patient_id
    JOIN doctors doctor ON doctor.id = a.doctor_id
    JOIN users doctor_user ON doctor_user.id = doctor.user_id
    WHERE a.id = ?
  `).get(row.id);

  const reports = db
    .prepare(`
      SELECT * FROM reports
      WHERE patient_id = ? AND (appointment_id = ? OR appointment_id IS NULL)
      ORDER BY uploaded_at DESC, id DESC
    `)
    .all(row.patient_id, row.id)
    .map((report) => ({
      id: report.id,
      originalName: report.original_name,
      description: report.description,
      uploadedAt: report.uploaded_at,
      appointmentId: report.appointment_id,
    }));

  return success(res, {
    roomName: row.jitsi_room_id,
    appointment: serializeAppointment(appointment),
    reports,
  }, 'OK');
}

module.exports = { getRoom };
