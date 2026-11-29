'use strict';

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const config = require('../config');

// Ensure the data folder exists before opening the SQLite file.
fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });

const db = new Database(config.dbPath);

// WAL improves concurrent reads; foreign keys keep relationships consistent.
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

// Idempotent schema: safe to run on every server start.
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    phone         TEXT    NOT NULL UNIQUE,
    email         TEXT    UNIQUE,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL CHECK (role IN ('patient', 'doctor', 'admin')),
    language      TEXT    NOT NULL DEFAULT 'en',
    village       TEXT,
    district      TEXT,
    age           INTEGER,
    gender        TEXT,
    active        INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS doctors (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id           INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    specialization    TEXT    NOT NULL,
    experience_years  INTEGER NOT NULL DEFAULT 0,
    languages         TEXT    NOT NULL DEFAULT 'en',
    bio               TEXT,
    approved          INTEGER NOT NULL DEFAULT 0 CHECK (approved IN (0, 1)),
    consultation_hours TEXT,
    created_at        TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS availability (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    doctor_id  INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TEXT    NOT NULL,
    end_time   TEXT    NOT NULL,
    UNIQUE (doctor_id, day_of_week, start_time)
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doctor_id     INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    date          TEXT    NOT NULL,
    time_slot     TEXT    NOT NULL,
    status        TEXT    NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
    jitsi_room_id TEXT    NOT NULL UNIQUE,
    notes         TEXT,
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  -- A cancelled appointment releases its slot; other statuses cannot overlap.
  CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_doctor_slot
    ON appointments (doctor_id, date, time_slot)
    WHERE status <> 'cancelled';

  CREATE TABLE IF NOT EXISTS reports (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    appointment_id INTEGER REFERENCES appointments(id) ON DELETE SET NULL,
    file_path     TEXT    NOT NULL,
    original_name TEXT,
    mime_type     TEXT,
    file_size     INTEGER,
    description   TEXT,
    uploaded_at   TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS prescriptions (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    appointment_id INTEGER NOT NULL UNIQUE REFERENCES appointments(id) ON DELETE CASCADE,
    diagnosis      TEXT    NOT NULL,
    medicines_json TEXT    NOT NULL DEFAULT '[]',
    advice         TEXT,
    follow_up_date TEXT,
    created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments (patient_id, date);
  CREATE INDEX IF NOT EXISTS idx_appointments_doctor  ON appointments (doctor_id, date);
  CREATE INDEX IF NOT EXISTS idx_reports_patient      ON reports (patient_id);
  CREATE INDEX IF NOT EXISTS idx_doctors_lookup       ON doctors (approved, specialization);
`);

// Lightweight migrations: CREATE TABLE IF NOT EXISTS never alters an existing
// table, so add any columns introduced after the first release explicitly.
const reportColumns = db.prepare('PRAGMA table_info(reports)').all().map((column) => column.name);
if (!reportColumns.includes('original_name')) db.exec('ALTER TABLE reports ADD COLUMN original_name TEXT');
if (!reportColumns.includes('mime_type')) db.exec('ALTER TABLE reports ADD COLUMN mime_type TEXT');
if (!reportColumns.includes('file_size')) db.exec('ALTER TABLE reports ADD COLUMN file_size INTEGER');

module.exports = db;
