'use strict';

const { failure } = require('./response');

/** Small dependency-free validation library tailored to our forms. */
const rules = {
  required: (label = 'This field') => (value) => {
    if (value === undefined || value === null || String(value).trim() === '') return `${label} is required`;
    return null;
  },
  min: (length, label = 'This field') => (value) =>
    value != null && String(value).trim().length < length ? `${label} must be at least ${length} characters` : null,
  max: (length, label = 'This field') => (value) =>
    value != null && String(value).length > length ? `${label} must be at most ${length} characters` : null,
  phone: (value) =>
    value != null && !/^[6-9]\d{9}$/.test(String(value).trim()) ? 'Enter a valid 10-digit Indian mobile number' : null,
  email: (value) =>
    value != null && String(value).trim() !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim())
      ? 'Enter a valid email address'
      : null,
  oneOf: (options, label = 'This field') => (value) =>
    value != null && !options.includes(value) ? `${label} must be one of: ${options.join(', ')}` : null,
  integer: (min, max, label = 'This field') => (value) => {
    if (value == null || value === '') return null;
    const number = Number(value);
    return !Number.isInteger(number) || number < min || number > max
      ? `${label} must be a whole number between ${min} and ${max}`
      : null;
  },
};

/**
 * Express middleware factory.
 * @example validate({ name: [rules.required('Name'), rules.max(80)] })
 */
function validate(schema) {
  return (req, res, next) => {
    const source = { ...(req.query || {}), ...(req.params || {}), ...(req.body || {}) };
    const details = [];

    for (const [field, checks] of Object.entries(schema)) {
      for (const check of checks) {
        const message = check(source[field], source);
        if (message) {
          details.push({ field, message });
          break; // one message per field keeps the UI tidy
        }
      }
    }

    if (details.length) {
      return failure(res, 422, 'Please check the highlighted fields', 'VALIDATION_ERROR', details);
    }
    return next();
  };
}

module.exports = { rules, validate };
