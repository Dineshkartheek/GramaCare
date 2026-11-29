'use strict';

/**
 * Demo data seeder.
 *   npm run seed          -> only seeds an empty database
 *   npm run seed:reset    -> clears demo data first (safe in development)
 */
const bcrypt = require('bcryptjs');
const db = require('./index');

const RESET = process.argv.includes('--reset');
const PASSWORD = 'Demo@123';
const passwordHash = bcrypt.hashSync(PASSWORD, 10);

const users = [
  { name: 'Admin GramaCare', phone: '9000000000', email: 'admin@gramacare.in', role: 'admin', village: 'Hyderabad', district: 'Hyderabad' },
  { name: 'Dr. Ananya Rao', phone: '9000000001', email: 'ananya@gramacare.in', role: 'doctor', village: 'Warangal', district: 'Warangal', specialization: 'General Physician', experienceYears: 12, languages: 'en,hi,te', bio: 'Family medicine and preventive care.', approved: 1 },
  { name: 'Dr. Vikram Singh', phone: '9000000002', email: 'vikram@gramacare.in', role: 'doctor', village: 'Nizamabad', district: 'Nizamabad', specialization: 'Pediatrics', experienceYears: 9, languages: 'en,hi', bio: 'Child health and nutrition specialist.', approved: 1 },
  { name: 'Dr. Meera Nair', phone: '9000000003', email: 'meera@gramacare.in', role: 'doctor', village: 'Karimnagar', district: 'Karimnagar', specialization: 'Gynecology', experienceYears: 15, languages: 'en,te', bio: 'Women’s health and maternal care.', approved: 1 },
  { name: 'Dr. Arjun Patel', phone: '9000000004', email: 'arjun@gramacare.in', role: 'doctor', village: 'Khammam', district: 'Khammam', specialization: 'Dermatology', experienceYears: 7, languages: 'en,hi', bio: 'Skin, hair and nail conditions.', approved: 1 },
  { name: 'Dr. Lakshmi Devi', phone: '9000000005', email: 'lakshmi@gramacare.in', role: 'doctor', village: 'Mahbubnagar', district: 'Mahbubnagar', specialization: 'Cardiology', experienceYears: 18, languages: 'en,hi,te', bio: 'Heart care and hypertension management.', approved: 1 },
  { name: 'Ramesh Kumar', phone: '9000000101', email: 'ramesh@example.com', role: 'patient', village: 'Sangareddy', district: 'Sangareddy', age: 38, gender: 'male' },
  { name: 'Sita Bai', phone: '9000000102', email: 'sita@example.com', role: 'patient', village: 'Narsapur', district: 'Medak', age: 29, gender: 'female' },
  { name: 'Lingappa Gowd', phone: '9000000103', email: 'lingappa@example.com', role: 'patient', village: 'Gadwal', district: 'Jogulamba', age: 54, gender: 'male' },
];

function run() {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (existing > 0 && !RESET) {
    console.log(`\nDatabase already has ${existing} users. Use "npm run seed:reset" to replace demo data.\n`);
    return;
  }

  const insertUser = db.prepare(`
    INSERT INTO users (name, phone, email, password_hash, role, language, village, district, age, gender)
    VALUES (@name, @phone, @email, @passwordHash, @role, 'en', @village, @district, @age, @gender)
  `);
  const insertDoctor = db.prepare(`
    INSERT INTO doctors (user_id, specialization, experience_years, languages, bio, approved)
    VALUES (@userId, @specialization, @experienceYears, @languages, @bio, @approved)
  `);
  const insertAvailability = db.prepare(`
    INSERT INTO availability (doctor_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)
  `);
  const insertAppointment = db.prepare(`
    INSERT INTO appointments (patient_id, doctor_id, date, time_slot, status, jitsi_room_id, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  db.transaction(() => {
    if (RESET) {
      db.exec(`
        DELETE FROM prescriptions; DELETE FROM reports; DELETE FROM appointments;
        DELETE FROM availability; DELETE FROM doctors; DELETE FROM users;
        DELETE FROM sqlite_sequence WHERE name IN ('users','doctors','appointments','reports','prescriptions');
      `);
    }

    const ids = {};
    for (const user of users) {
      const info = insertUser.run({
        name: user.name,
        phone: user.phone,
        email: user.email,
        passwordHash,
        role: user.role,
        village: user.village,
        district: user.district,
        age: user.age ?? null,
        gender: user.gender ?? null,
      });
      ids[user.phone] = Number(info.lastInsertRowid);

      if (user.role === 'doctor') {
        const doctorInfo = insertDoctor.run({
          userId: ids[user.phone],
          specialization: user.specialization,
          experienceYears: user.experienceYears,
          languages: user.languages,
          bio: user.bio,
          approved: user.approved,
        });
        ids[`doctor:${user.phone}`] = Number(doctorInfo.lastInsertRowid);

        // Monday–Friday, 9am–5pm slots for every demo doctor.
        for (let day = 1; day <= 5; day += 1) {
          insertAvailability.run(ids[`doctor:${user.phone}`], day, '09:00', '17:00');
        }
      }
    }

    const isoDate = (offsetDays) => {
      const date = new Date();
      date.setDate(date.getDate() + offsetDays);
      return date.toISOString().slice(0, 10);
    };

    insertAppointment.run(
      ids['9000000101'], ids['doctor:9000000001'], isoDate(1), '10:00', 'confirmed',
      'GramaCare-Demo-101', 'Fever since 3 days',
    );
    insertAppointment.run(
      ids['9000000102'], ids['doctor:9000000002'], isoDate(-2), '11:30', 'completed',
      'GramaCare-Demo-102', 'Child cough and cold',
    );
    insertAppointment.run(
      ids['9000000103'], ids['doctor:9000000003'], isoDate(2), '14:00', 'pending',
      'GramaCare-Demo-103', 'Blood pressure review',
    );

    // Unapproved doctor to demonstrate the admin approval queue.
    const pendingInfo = insertUser.run({
      name: 'Dr. Kavya Sharma', phone: '9000000006', email: 'kavya@gramacare.in',
      passwordHash, role: 'doctor', village: 'Sircilla', district: 'Rajanna Sircilla', age: null, gender: null,
    });
    insertDoctor.run({
      userId: Number(pendingInfo.lastInsertRowid), specialization: 'ENT', experienceYears: 4,
      languages: 'en,hi', bio: 'Ear, nose and throat care.', approved: 0,
    });
  })();

  console.log(`\n  Demo data ready. Password for every account: ${PASSWORD}`);
  console.log('  Admin:  9000000000');
  console.log('  Doctors: 9000000001 - 9000000006');
  console.log('  Patients: 9000000101 - 9000000103\n');
  db.close();
}

try {
  run();
} catch (error) {
  console.error('Seed failed:', error);
  db.close();
  process.exitCode = 1;
}
