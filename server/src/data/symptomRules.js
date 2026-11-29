'use strict';

/**
 * Transparent, rule-based triage — not a diagnosis. All results are returned
 * as stable codes so the client can show them in English, Hindi or Telugu.
 */

const SYMPTOMS = [
  'fever', 'cough', 'cold', 'soreThroat', 'headache', 'bodyAche', 'fatigue',
  'nausea', 'vomiting', 'diarrhea', 'stomachPain', 'rash', 'itching',
  'jointPain', 'backPain', 'earPain', 'eyeIrritation', 'burningUrination',
  'reducedAppetite', 'dizziness',
];

const RED_FLAGS = [
  'breathingTrouble', 'chestPain', 'fainting', 'confusion',
  'severeBleeding', 'strokeSigns', 'unableToDrink',
];

const SEVERITIES = ['mild', 'moderate', 'severe'];
const SELF_CARE_SYMPTOMS = ['cold', 'soreThroat', 'fatigue', 'headache', 'bodyAche'];

const has = (list, ...codes) => codes.some((code) => list.includes(code)); // any
const all = (list, ...codes) => codes.every((code) => list.includes(code)); // together

function rank(level) {
  return { selfCare: 0, consultDoctor: 1, urgentCare: 2, emergency: 3 }[level] ?? 1;
}

/** Escalates only in one direction so an emergency is never downgraded. */
function escalate(current, candidate) {
  return rank(candidate) > rank(current) ? candidate : current;
}

function assess({ symptoms = [], age = 30, durationDays = 1, severity = 'mild', redFlags = [] }) {
  const selected = new Set(symptoms);
  let level = 'consultDoctor';

  // 1. Emergency signs always win.
  if (redFlags.length > 0) level = 'emergency';

  // 2. Vulnerable ages and long/severe illness need faster attention.
  if (age < 1 && selected.has('fever')) level = escalate(level, 'urgentCare');
  if (age >= 65 && has(symptoms, 'fever', 'dizziness', 'cough')) level = escalate(level, 'urgentCare');
  if (severity === 'severe') level = escalate(level, 'urgentCare');
  if (durationDays >= 7 && selected.has('fever')) level = escalate(level, 'urgentCare');
  if (age < 5 && has(symptoms, 'vomiting', 'diarrhea') && durationDays >= 2) level = escalate(level, 'urgentCare');
  if (all(symptoms, 'headache', 'dizziness')) level = escalate(level, 'urgentCare');
  if (all(symptoms, 'burningUrination', 'fever')) level = escalate(level, 'urgentCare');

  // 3. Short, mild, uncomplicated complaints can be managed at home.
  const onlyMinor = symptoms.length > 0 && symptoms.every((code) => SELF_CARE_SYMPTOMS.includes(code));
  if (onlyMinor && severity === 'mild' && durationDays <= 3 && level === 'consultDoctor') level = 'selfCare';

  // Possible conditions (ordered by specificity).
  const conditions = [];
  if (all(symptoms, 'fever', 'rash')) conditions.push('feverWithRash');
  if (all(symptoms, 'vomiting', 'diarrhea')) conditions.push('gastroenteritis', 'dehydrationRisk');
  if (selected.has('fever') && has(symptoms, 'cough', 'cold', 'soreThroat')) {
    conditions.push('viralFever', 'respiratoryInfection');
  }
  if (has(symptoms, 'rash', 'itching')) conditions.push('skinAllergy');
  if (selected.has('burningUrination')) conditions.push('urinaryInfection');
  if (has(symptoms, 'jointPain', 'backPain')) conditions.push('musculoskeletalPain');
  if (all(symptoms, 'headache', 'dizziness')) conditions.push('migraineOrVertigo');
  if (selected.has('fever') && conditions.length === 0) conditions.push('fever');
  if (conditions.length === 0) conditions.push('generalIllness');

  // Practical self-care advice appropriate to the level.
  let careTips = [];
  if (level === 'emergency') {
    careTips = ['call108', 'doNotDelay'];
  } else {
    if (has(symptoms, 'vomiting', 'diarrhea')) careTips.push('smallFeeds', 'fluids');
    if (selected.has('fever')) careTips.push('fluids', 'paracetamol');
    if (onlyMinor) careTips.push('rest', 'warmSaltWater');
    if (has(symptoms, 'cough', 'cold')) careTips.push('steam');
    if (level === 'consultDoctor' || level === 'urgentCare') careTips.push('avoidSelfMedication', 'seekCare');
    if (!careTips.length) careTips.push('rest', 'fluids', 'seekCare');
  }

  let suggestedSpecialization = 'General Physician';
  if (has(symptoms, 'rash', 'itching')) suggestedSpecialization = 'Dermatology';
  if (has(symptoms, 'jointPain', 'backPain')) suggestedSpecialization = 'Orthopedics';
  if (age > 0 && age < 12 && !has(symptoms, 'rash', 'jointPain', 'backPain')) suggestedSpecialization = 'Pediatrics';

  return {
    level,
    callEmergency: level === 'emergency',
    possibleConditions: [...new Set(conditions)].slice(0, 4),
    careTips: [...new Set(careTips)].slice(0, 6),
    suggestedSpecialization,
    matchedRedFlags: [...redFlags],
    durationDays,
    severity,
    disclaimer: true,
  };
}

module.exports = { SYMPTOMS, RED_FLAGS, SEVERITIES, assess };
