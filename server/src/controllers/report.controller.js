'use strict';

const fs = require('fs');
const path = require('path');
const db = require('../db');
const { uploadDir } = require('../middleware/upload');
const { success, failure } = require('../utils/response');
const { validate, rules } = require('../utils/validate');

function serialize(row) {
  return {
    id: row.id,
    patientId: row.patient_id,
    appointmentId: row.appointment_id,
    originalName: row.original_name,
    description: row.description,
    mimeType: row.mime_type,
    fileSize: row.file_size,
    uploadedAt: row.uploaded_at,
  };
}

const uploadValidation = validate({
  description: [rules.max(500, 'Description')],
  appointmentId: [rules.integer(1, 1000000, 'Appointment')],
});

/** Multer has already written the file; only the DB row remains. */
function uploadReport(req, res) {
  if (!req.file) return failure(res, 400, 'Please choose a PDF, JPG or PNG file', 'NO_FILE');

  if (req.body.appointmentId) {
    const appointment = db
      .prepare('SELECT id FROM appointments WHERE id = ? AND patient_id = ?')
      .get(req.body.appointmentId, req.user.id);
    if (!appointment) {
      fs.unlinkSync(req.file.path); // don't leave an orphaned file behind
      return failure(res, 404, 'Appointment not found', 'APPOINTMENT_NOT_FOUND');
    }
  }

  const info = db.prepare(`
    INSERT INTO reports (patient_id, appointment_id, file_path, original_name, mime_type, file_size, description)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    req.user.id,
    req.body.appointmentId || null,
    req.file.filename,
    req.file.originalname,
    req.file.mimetype,
    req.file.size,
    req.body.description ? String(req.body.description).trim() : null,
  );

  const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(Number(info.lastInsertRowid));
  return success(res, { report: serialize(report) }, 'Report uploaded', 201);
}

function listReports(req, res) {
  const where = [];
  const params = [];

  if (req.user.role === 'patient') {
    where.push('r.patient_id = ?');
    params.push(req.user.id);
  } else if (req.user.role === 'doctor') {
    // Doctors can see reports of patients they have consulted (or are consulting).
    where.push('r.patient_id IN (SELECT patient_id FROM appointments WHERE doctor_id = (SELECT id FROM doctors WHERE user_id = ?))');
    params.push(req.user.id);
  } else {
    return failure(res, 403, 'Reports are only available to patients and doctors', 'FORBIDDEN');
  }

  if (req.query.appointmentId) {
    where.push('r.appointment_id = ?');
    params.push(req.query.appointmentId);
  }

  const reports = db
    .prepare(`SELECT r.* FROM reports r WHERE ${where.join(' AND ')} ORDER BY r.uploaded_at DESC, r.id DESC`)
    .all(...params)
    .map(serialize);

  return success(res, { reports }, 'OK');
}

function getReportForUser(id, user) {
  const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(id);
  if (!report) return { error: 'Report not found' };

  if (user.role === 'patient' && report.patient_id === user.id) return { report };
  if (user.role === 'doctor') {
    const shared = db.prepare(`
      SELECT 1 FROM appointments
      WHERE doctor_id = (SELECT id FROM doctors WHERE user_id = ?) AND patient_id = ?
    `).get(user.id, report.patient_id);
    if (shared) return { report };
  }
  return { error: 'You do not have access to this report' };
}

const idValidation = validate({
  id: [rules.required('Report id'), rules.integer(1, 1000000, 'Report id')],
});

function getReport(req, res) {
  const { report, error } = getReportForUser(req.params.id, req.user);
  if (error) return failure(res, error === 'Report not found' ? 404 : 403, error, 'FORBIDDEN');
  return success(res, { report: serialize(report) }, 'OK');
}

/** Streams the protected file with authorization checks (never a public static path). */
function downloadReport(req, res) {
  const { report, error } = getReportForUser(req.params.id, req.user);
  if (error) return failure(res, error === 'Report not found' ? 404 : 403, error, 'FORBIDDEN');

  const filePath = path.join(uploadDir, report.file_path);
  if (!fs.existsSync(filePath)) return failure(res, 404, 'The file is no longer on the server', 'FILE_MISSING');

  return res.download(filePath, report.original_name || 'report', (downloadError) => {
    if (downloadError && !res.headersSent) {
      failure(res, 500, 'Could not download the report', 'DOWNLOAD_ERROR');
    }
  });
}

/** Patients can remove their own reports (file + record together). */
function deleteReport(req, res) {
  const report = db.prepare('SELECT * FROM reports WHERE id = ? AND patient_id = ?').get(req.params.id, req.user.id);
  if (!report) return failure(res, 404, 'Report not found', 'REPORT_NOT_FOUND');

  const filePath = path.join(uploadDir, report.file_path);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  db.prepare('DELETE FROM reports WHERE id = ?').run(report.id);

  return success(res, null, 'Report deleted');
}

module.exports = { uploadReport, uploadValidation, listReports, getReport, downloadReport, deleteReport, idValidation };
