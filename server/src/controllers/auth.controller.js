'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');
const { success, failure } = require('../utils/response');
const { rules, validate } = require('../utils/validate');
const { LANGUAGES, GENDERS, SPECIALIZATIONS } = require('../constants');

/** Shared public-facing user shape — never expose the password hash. */
function publicUser(user) {
  const base = {
    id: user.id,
    name: user.name,
    phone: user.phone,
    email: user.email,
    role: user.role,
    language: user.language,
    village: user.village,
    district: user.district,
    age: user.age,
    gender: user.gender,
    createdAt: user.created_at,
  };

  if (user.role === 'doctor') {
    const doctor = db.prepare('SELECT * FROM doctors WHERE user_id = ?').get(user.id);
    base.doctor = doctor
      ? {
          id: doctor.id,
          specialization: doctor.specialization,
          experienceYears: doctor.experience_years,
          languages: doctor.languages,
          bio: doctor.bio,
          consultationHours: doctor.consultation_hours,
          approved: Boolean(doctor.approved),
        }
      : null;
  }
  return base;
}

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
}

const registerValidation = validate({
  name: [rules.required('Name'), rules.min(2, 'Name'), rules.max(80, 'Name')],
  phone: [rules.required('Phone number'), rules.phone],
  password: [rules.required('Password'), rules.min(6, 'Password'), rules.max(100, 'Password')],
  role: [rules.required('Role'), rules.oneOf(['patient', 'doctor'], 'Role')],
  email: [rules.email, rules.max(120, 'Email')],
  age: [rules.required('Age'), rules.integer(1, 120, 'Age')],
  gender: [rules.required('Gender'), rules.oneOf(GENDERS, 'Gender')],
  village: [rules.required('Village'), rules.max(80, 'Village')],
  district: [rules.required('District'), rules.max(80, 'District')],
  language: [rules.oneOf(LANGUAGES, 'Language')],
  // Doctor-only fields. Public registration can never create an admin.
  specialization: [
    (value, body) =>
      body.role === 'doctor' && !value ? 'Specialization is required for doctors' : null,
    (value) => value && !SPECIALIZATIONS.includes(value) ? 'Choose a valid specialization' : null,
  ],
  experienceYears: [
    (value, body) => (body.role === 'doctor' && (value === undefined || value === '') ? 'Experience is required for doctors' : null),
    rules.integer(0, 60, 'Experience'),
  ],
});

function register(req, res) {
  const body = req.body || {};
  const role = body.role === 'doctor' ? 'doctor' : 'patient';

  if (body.email && db.prepare('SELECT id FROM users WHERE email = ?').get(body.email.trim().toLowerCase())) {
    return failure(res, 409, 'An account with this email already exists', 'EMAIL_TAKEN');
  }
  if (db.prepare('SELECT id FROM users WHERE phone = ?').get(String(body.phone).trim())) {
    return failure(res, 409, 'An account with this phone number already exists', 'PHONE_TAKEN');
  }

  const passwordHash = bcrypt.hashSync(body.password, 10);
  const createUser = db.prepare(`
    INSERT INTO users (name, phone, email, password_hash, role, language, village, district, age, gender)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const createDoctor = db.prepare(`
    INSERT INTO doctors (user_id, specialization, experience_years, languages, bio, approved)
    VALUES (?, ?, ?, ?, ?, 0)
  `);

  // Transaction guarantees we never end up with a doctor account without a profile.
  const transaction = db.transaction(() => {
    const info = createUser.run(
      String(body.name).trim(),
      String(body.phone).trim(),
      body.email ? String(body.email).trim().toLowerCase() : null,
      passwordHash,
      role,
      body.language || 'en',
      String(body.village).trim(),
      String(body.district).trim(),
      Number(body.age),
      body.gender,
    );
    const userId = Number(info.lastInsertRowid);
    if (role === 'doctor') {
      createDoctor.run(
        userId,
        body.specialization,
        Number(body.experienceYears),
        String(body.languages || body.language || 'en'),
        body.bio ? String(body.bio).trim() : null,
      );
    }
    return db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  });

  const user = transaction();
  return success(
    res,
    { token: signToken(user), user: publicUser(user) },
    role === 'doctor'
      ? 'Registration successful. Your account is pending admin approval.'
      : 'Welcome to GramaCare!',
    201,
  );
}

const loginValidation = validate({
  identifier: [rules.required('Phone number or email')],
  password: [rules.required('Password')],
});

function login(req, res) {
  const identifier = String(req.body.identifier).trim().toLowerCase();
  const user = db
    .prepare('SELECT * FROM users WHERE phone = ? OR email = ?')
    .get(identifier, identifier);

  if (!user || !bcrypt.compareSync(req.body.password, user.password_hash)) {
    return failure(res, 401, 'Incorrect phone/email or password', 'INVALID_CREDENTIALS');
  }
  if (!user.active) {
    return failure(res, 403, 'This account has been deactivated. Please contact support.', 'ACCOUNT_INACTIVE');
  }

  return success(res, { token: signToken(user), user: publicUser(user) }, 'Logged in successfully');
}

function me(req, res) {
  return success(res, { user: publicUser(req.user) }, 'OK');
}

module.exports = { register, registerValidation, login, loginValidation, me, SPECIALIZATIONS, publicUser };
