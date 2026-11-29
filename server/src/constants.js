'use strict';

// Single source of truth shared by registration and doctor listings.
const SPECIALIZATIONS = [
  'General Physician',
  'Pediatrics',
  'Gynecology',
  'Dermatology',
  'Cardiology',
  'Orthopedics',
  'ENT',
  'Diabetology',
];

const LANGUAGES = ['en', 'hi', 'te'];
const GENDERS = ['male', 'female', 'other'];
const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];
const SLOT_MINUTES = 30;
const MAX_BOOKING_DAYS = 90;

module.exports = {
  SPECIALIZATIONS,
  LANGUAGES,
  GENDERS,
  APPOINTMENT_STATUSES,
  SLOT_MINUTES,
  MAX_BOOKING_DAYS,
};
