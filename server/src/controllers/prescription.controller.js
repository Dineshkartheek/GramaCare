'use strict';

const PDFDocument = require('pdfkit');
const db = require('../db');
const { success, failure } = require('../utils/response');
const { validate, rules } = require('../utils/validate');
const { isValidDate } = require('../utils/dates');

const PRESCRIPTION_SELECT = `
  SELECT p.*, a.patient_id, a.doctor_id, a.date AS appointment_date, a.time_slot,
         patient.name AS patient_name, patient.age AS patient_age, patient.gender AS patient_gender,
         doctor_user.name AS doctor_name, doctor.specialization
  FROM prescriptions p
  JOIN appointments a ON a.id = p.appointment_id
  JOIN users patient ON patient.id = a.patient_id
  JOIN doctors doctor ON doctor.id = a.doctor_id
  JOIN users doctor_user ON doctor_user.id = doctor.user_id
`;

function serialize(row) {
  let medicines = [];
  try {
    medicines = JSON.parse(row.medicines_json || '[]');
  } catch {
    medicines = [];
  }
  return {
    id: row.id,
    appointmentId: row.appointment_id,
    patientId: row.patient_id,
    diagnosis: row.diagnosis,
    medicines,
    advice: row.advice,
    followUpDate: row.follow_up_date,
    createdAt: row.created_at,
    patientName: row.patient_name,
    doctorName: row.doctor_name,
    specialization: row.specialization,
    appointmentDate: row.appointment_date,
  };
}

const prescriptionValidation = validate({
  diagnosis: [rules.required('Diagnosis'), rules.min(3, 'Diagnosis'), rules.max(500, 'Diagnosis')],
  medicines: [
    (value) => (Array.isArray(value) && value.length > 0 ? null : 'Add at least one medicine'),
    (value) => (Array.isArray(value) && value.length > 20 ? 'Maximum 20 medicines' : null),
    (value) =>
      Array.isArray(value) && value.some((item) => !item?.name?.trim() || !item?.dosage?.trim() || !item?.duration?.trim())
        ? 'Each medicine needs a name, dosage and duration'
        : null,
  ],
  advice: [rules.max(1000, 'Advice')],
  followUpDate: [(value) => (!value || isValidDate(value) ? null : 'Enter a valid follow-up date')],
});

/** Fetch a prescription only for the patient or doctor involved. */
function getForUser(id, user) {
  const row = db.prepare(`${PRESCRIPTION_SELECT} WHERE p.id = ?`).get(id);
  if (!row) return { error: 'Prescription not found' };

  const allowed =
    (user.role === 'patient' && row.patient_id === user.id) ||
    (user.role === 'doctor' && db.prepare('SELECT 1 FROM doctors WHERE id = ? AND user_id = ?').get(row.doctor_id, user.id));
  if (!allowed && user.role !== 'admin') return { error: 'You do not have access to this prescription' };
  return { prescription: row };
}

function createPrescription(req, res) {
  const appointment = db.prepare(`
    SELECT a.*, d.user_id AS doctor_user_id
    FROM appointments a JOIN doctors d ON d.id = a.doctor_id
    WHERE a.id = ?
  `).get(req.body.appointmentId);

  if (!appointment) return failure(res, 404, 'Appointment not found', 'APPOINTMENT_NOT_FOUND');
  if (appointment.doctor_user_id !== req.user.id) {
    return failure(res, 403, 'You can only prescribe for your own appointments', 'FORBIDDEN');
  }
  if (!['confirmed', 'completed'].includes(appointment.status)) {
    return failure(res, 409, 'The consultation must be confirmed before writing a prescription', 'APPOINTMENT_NOT_CONFIRMED');
  }
  if (db.prepare('SELECT id FROM prescriptions WHERE appointment_id = ?').get(appointment.id)) {
    return failure(res, 409, 'A prescription already exists. Edit it instead.', 'PRESCRIPTION_EXISTS');
  }

  const info = db.prepare(`
    INSERT INTO prescriptions (appointment_id, diagnosis, medicines_json, advice, follow_up_date)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    appointment.id,
    String(req.body.diagnosis).trim(),
    JSON.stringify(req.body.medicines),
    req.body.advice ? String(req.body.advice).trim() : null,
    req.body.followUpDate || null,
  );

  // Issuing a prescription completes the consultation.
  db.prepare("UPDATE appointments SET status = 'completed' WHERE id = ?").run(appointment.id);

  const prescription = db.prepare(`${PRESCRIPTION_SELECT} WHERE p.id = ?`).get(Number(info.lastInsertRowid));
  return success(res, { prescription: serialize(prescription) }, 'Prescription created', 201);
}

function updatePrescription(req, res) {
  const { prescription, error } = getForUser(req.params.id, req.user);
  if (error) return failure(res, error === 'Prescription not found' ? 404 : 403, error, 'FORBIDDEN');
  if (req.user.role !== 'doctor') return failure(res, 403, 'Only a doctor can edit a prescription', 'FORBIDDEN');

  db.prepare(`
    UPDATE prescriptions SET diagnosis = ?, medicines_json = ?, advice = ?, follow_up_date = ? WHERE id = ?
  `).run(
    String(req.body.diagnosis).trim(),
    JSON.stringify(req.body.medicines),
    req.body.advice ? String(req.body.advice).trim() : null,
    req.body.followUpDate || null,
    prescription.id,
  );

  const updated = db.prepare(`${PRESCRIPTION_SELECT} WHERE p.id = ?`).get(prescription.id);
  return success(res, { prescription: serialize(updated) }, 'Prescription updated');
}

function listPrescriptions(req, res) {
  const where = [];
  const params = [];
  if (req.user.role === 'patient') {
    where.push('a.patient_id = ?');
    params.push(req.user.id);
  } else if (req.user.role === 'doctor') {
    where.push('a.doctor_id = (SELECT id FROM doctors WHERE user_id = ?)');
    params.push(req.user.id);
  } else {
    return failure(res, 403, 'Prescriptions are only available to patients and doctors', 'FORBIDDEN');
  }

  const prescriptions = db
    .prepare(`${PRESCRIPTION_SELECT} WHERE ${where.join(' AND ')} ORDER BY p.created_at DESC, p.id DESC`)
    .all(...params)
    .map(serialize);

  return success(res, { prescriptions }, 'OK');
}

function getPrescription(req, res) {
  const { prescription, error } = getForUser(req.params.id, req.user);
  if (error) return failure(res, error === 'Prescription not found' ? 404 : 403, error, 'FORBIDDEN');
  return success(res, { prescription: serialize(prescription) }, 'OK');
}

/** Generates a printable prescription PDF on the fly (no stored files). */
function downloadPdf(req, res) {
  const { prescription, error } = getForUser(req.params.id, req.user);
  if (error) return failure(res, error === 'Prescription not found' ? 404 : 403, error, 'FORBIDDEN');

  const data = serialize(prescription);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="prescription-${data.id}.pdf"`);

  const doc = new PDFDocument({ size: 'A4', margin: 48, bufferPages: true });
  doc.pipe(res);

  const line = (y) => {
    doc.moveTo(48, y).lineTo(547, y).strokeColor('#cbd5e1').stroke();
  };

  doc.fillColor('#047857').fontSize(24).font('Helvetica-Bold').text('GramaCare');
  doc.fillColor('#64748b').fontSize(10).font('Helvetica').text('Digital Prescription · Healthcare for every village');
  doc.moveDown(0.6);
  line(doc.y);

  doc.fillColor('#0f172a').fontSize(12).font('Helvetica-Bold').text('Patient', 48, doc.y + 10);
  doc.font('Helvetica').fontSize(11).text(`${data.patientName}${data.patientAge ? `, ${data.patientAge} yrs` : ''}`);
  doc.font('Helvetica-Bold').text('Doctor', 300, doc.y - 34);
  doc.font('Helvetica').text(`${data.doctorName}${data.specialization ? ` (${data.specialization})` : ''}`, 300);
  doc.text(`Date: ${data.appointmentDate || ''}`);
  doc.moveDown(0.8);

  doc.font('Helvetica-Bold').fontSize(12).fillColor('#047857').text('Diagnosis');
  doc.font('Helvetica').fontSize(11).fillColor('#0f172a').text(data.diagnosis || '-');
  doc.moveDown(0.7);

  doc.font('Helvetica-Bold').fontSize(12).fillColor('#047857').text('Medicines');
  data.medicines.forEach((medicine, index) => {
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text(`${index + 1}. ${medicine.name}`);
    doc.font('Helvetica').fontSize(10).fillColor('#475569').text(`Dosage: ${medicine.dosage}    Duration: ${medicine.duration}`);
  });
  doc.moveDown(0.7);

  doc.font('Helvetica-Bold').fontSize(12).fillColor('#047857').text('Advice');
  doc.font('Helvetica').fontSize(11).fillColor('#0f172a').text(data.advice || '-');
  doc.moveDown(0.7);

  if (data.followUpDate) {
    doc.font('Helvetica-Bold').fontSize(11).text(`Follow-up: ${data.followUpDate}`);
  }

  doc.moveDown(1.5);
  line(doc.y);
  doc.font('Helvetica').fontSize(9).fillColor('#64748b').text(
    'This prescription was issued through GramaCare after a video consultation. Please consult a doctor if symptoms worsen.',
    { width: 460 },
  );
  doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`);
  doc.end();
}

const idValidation = validate({
  id: [rules.required('Prescription id'), rules.integer(1, 1000000, 'Prescription id')],
});
const appointmentIdValidation = validate({
  appointmentId: [rules.required('Appointment'), rules.integer(1, 1000000, 'Appointment')],
});

module.exports = {
  createPrescription,
  prescriptionValidation,
  appointmentIdValidation,
  updatePrescription,
  listPrescriptions,
  getPrescription,
  downloadPdf,
  idValidation,
};
