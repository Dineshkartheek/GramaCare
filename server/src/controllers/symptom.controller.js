'use strict';

const { success } = require('../utils/response');
const { validate, rules } = require('../utils/validate');
const { SYMPTOMS, RED_FLAGS, SEVERITIES, assess } = require('../data/symptomRules');

/** Catalog shown by the UI, with stable codes it can translate. */
function getCatalog(req, res) {
  return success(res, { symptoms: SYMPTOMS, redFlags: RED_FLAGS, severities: SEVERITIES }, 'OK');
}

const checkValidation = validate({
  symptoms: [
    (value) => (Array.isArray(value) && value.length > 0 ? null : 'Choose at least one symptom'),
    (value) => (Array.isArray(value) && value.length <= 12 ? null : 'Choose at most 12 symptoms'),
    (value) => (Array.isArray(value) && value.every((code) => SYMPTOMS.includes(code)) ? null : 'One or more symptoms are not recognised'),
  ],
  redFlags: [
    (value) => (value === undefined || Array.isArray(value) ? null : 'Red flags must be a list'),
    (value) => (!value || value.every((code) => RED_FLAGS.includes(code)) ? null : 'One or more warning signs are not recognised'),
  ],
  age: [rules.required('Age'), rules.integer(0, 120, 'Age')],
  durationDays: [rules.required('Duration'), rules.integer(0, 365, 'Duration')],
  severity: [rules.required('Severity'), rules.oneOf(SEVERITIES, 'Severity')],
});

function checkSymptoms(req, res) {
  const result = assess({
    symptoms: req.body.symptoms,
    redFlags: req.body.redFlags || [],
    age: Number(req.body.age),
    durationDays: Number(req.body.durationDays),
    severity: req.body.severity,
  });
  return success(res, { assessment: result }, 'Assessment ready');
}

module.exports = { getCatalog, checkValidation, checkSymptoms };
