'use strict';

const { SLOT_MINUTES } = require('../constants');

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const pad = (number) => String(number).padStart(2, '0');

function isValidDate(value) {
  if (!DATE_PATTERN.test(value || '')) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function isValidTime(value) {
  return TIME_PATTERN.test(value || '');
}

/** Local calendar date (not UTC) so "today" matches the user's device. */
function todayString() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function addDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday, computed in UTC to avoid timezone drift. */
function dayOfWeek(dateString) {
  return new Date(`${dateString}T00:00:00Z`).getUTCDay();
}

function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function fromMinutes(total) {
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

function generateSlots(startTime, endTime, step = SLOT_MINUTES) {
  const slots = [];
  const end = toMinutes(endTime);
  for (let current = toMinutes(startTime); current + step <= end; current += step) {
    slots.push(fromMinutes(current));
  }
  return slots;
}

function isSlotInWindow(time, startTime, endTime, step = SLOT_MINUTES) {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  const slot = toMinutes(time);
  return slot >= start && slot + step <= end;
}

/** True when the slot has already started (with a short join buffer). */
function hasSlotPassed(dateString, time) {
  const slotTime = new Date(`${dateString}T${time}:00`);
  return slotTime.getTime() <= Date.now();
}

module.exports = {
  isValidDate,
  isValidTime,
  todayString,
  addDays,
  dayOfWeek,
  toMinutes,
  fromMinutes,
  generateSlots,
  isSlotInWindow,
  hasSlotPassed,
};
