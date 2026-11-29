import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Activity, AlertTriangle, CheckCircle2, Phone, RotateCcw, Stethoscope } from 'lucide-react';
import api from '../lib/api';
import useFetch from '../hooks/useFetch';
import { Alert, Field, Spinner } from '../components/UI';

const FALLBACK = {
  symptoms: ['fever', 'cough', 'cold', 'soreThroat', 'headache', 'bodyAche', 'fatigue', 'vomiting', 'diarrhea', 'stomachPain', 'rash', 'jointPain', 'dizziness'],
  redFlags: ['breathingTrouble', 'chestPain', 'fainting', 'confusion', 'severeBleeding', 'strokeSigns', 'unableToDrink'],
  severities: ['mild', 'moderate', 'severe'],
};

const LEVEL_STYLES = {
  emergency: { badge: 'bg-red-600 text-white', panel: 'border-red-300 bg-red-50' },
  urgentCare: { badge: 'bg-orange-500 text-white', panel: 'border-orange-300 bg-orange-50' },
  consultDoctor: { badge: 'bg-brand-600 text-white', panel: 'border-brand-300 bg-brand-50' },
  selfCare: { badge: 'bg-blue-600 text-white', panel: 'border-blue-300 bg-blue-50' },
};

export default function SymptomChecker() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState([]);
  const [redFlags, setRedFlags] = useState([]);
  const [age, setAge] = useState(30);
  const [durationDays, setDurationDays] = useState(1);
  const [severity, setSeverity] = useState('mild');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const catalog = useFetch(() => api.get('/symptom-check/catalog').then((r) => r.data.data), []);
  const symptomCodes = catalog.data?.symptoms || FALLBACK.symptoms;
  const flagCodes = catalog.data?.redFlags || FALLBACK.redFlags;

  const toggle = (code, list, setter) => {
    setter(list.includes(code) ? list.filter((item) => item !== code) : [...list, code]);
    setError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    if (selected.length === 0) {
      setError(t('symptomChecker.validation'));
      return;
    }
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const response = await api.post('/symptom-check/check', { symptoms: selected, redFlags, age: Number(age), durationDays: Number(durationDays), severity });
      setResult(response.data.data.assessment);
    } catch (err) {
      setError(err.message || t('symptomChecker.error'));
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setSelected([]);
    setRedFlags([]);
    setAge(30);
    setDurationDays(1);
    setSeverity('mild');
    setResult(null);
    setError('');
  };

  const levelStyle = result ? LEVEL_STYLES[result.level] || LEVEL_STYLES.consultDoctor : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
          <Activity className="h-7 w-7" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">{t('symptomChecker.title')}</h1>
          <p className="mt-1 text-lg text-slate-600">{t('symptomChecker.subtitle')}</p>
        </div>
      </div>

      <div className="mt-6">
        <Alert type="info" title={t('symptomChecker.redFlagTitle')}>{t('symptomChecker.redFlagHelp')}</Alert>
      </div>

      {!result && (
        <form onSubmit={submit} className="card mt-7 space-y-7">
          <fieldset>
            <legend className="label text-base">{t('symptomChecker.symptomsLabel')}</legend>
            <p className="mb-3 text-sm text-slate-500">{t('symptomChecker.symptomsHint')}</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {symptomCodes.map((code) => {
                const active = selected.includes(code);
                return (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggle(code, selected, setSelected)}
                    className={`min-h-[56px] rounded-xl border-2 px-3 py-2 text-sm font-bold ${active ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-brand-400 hover:bg-brand-50'}`}
                  >
                    {t(`symptomChecker.item_${code}`)}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-3">
            <Field id="symptom-age" label={t('symptomChecker.ageLabel')}>
              <input id="symptom-age" type="number" min="0" max="120" className="input" value={age} onChange={(e) => setAge(e.target.value)} required />
            </Field>
            <Field id="symptom-days" label={t('symptomChecker.durationLabel')}>
              <input id="symptom-days" type="number" min="0" max="365" className="input" value={durationDays} onChange={(e) => setDurationDays(e.target.value)} required />
            </Field>
            <Field id="symptom-severity" label={t('symptomChecker.severityLabel')}>
              <select id="symptom-severity" className="input" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                {(catalog.data?.severities || FALLBACK.severities).map((level) => (
                  <option key={level} value={level}>{t(`symptomChecker.severity_${level}`)}</option>
                ))}
              </select>
            </Field>
          </div>

          <fieldset className="rounded-xl border-2 border-red-100 bg-red-50/50 p-4">
            <legend className="label text-base text-red-800">{t('symptomChecker.redFlagTitle')}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {flagCodes.map((code) => (
                <label key={code} className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg bg-white p-3 text-sm font-bold text-slate-700">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-red-600"
                    checked={redFlags.includes(code)}
                    onChange={() => toggle(code, redFlags, setRedFlags)}
                  />
                  {t(`symptomChecker.flag_${code}`)}
                </label>
              ))}
            </div>
          </fieldset>

          {error && <Alert onClose={() => setError('')}>{error}</Alert>}

          <button type="submit" className="btn-primary w-full text-lg" disabled={busy}>
            {busy ? <Spinner label={t('symptomChecker.checking')} /> : t('symptomChecker.check')}
          </button>
        </form>
      )}

      {result && (
        <section className={`card mt-7 border-2 ${levelStyle.panel}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-slate-900">{t('symptomChecker.resultTitle')}</h2>
            <span className={`badge ${levelStyle.badge}`}>{t(`symptomChecker.level_${result.level}`)}</span>
          </div>
          <p className="mt-4 text-lg font-bold text-slate-800">{t(`symptomChecker.levelHelp_${result.level}`)}</p>

          {result.callEmergency && (
            <a href="tel:108" className="btn-danger mt-5 w-full text-lg">
              <Phone className="h-6 w-6" aria-hidden="true" />
              {t('symptomChecker.call108')}
            </a>
          )}

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div className="rounded-xl bg-white p-4">
              <h3 className="font-extrabold text-slate-900">{t('symptomChecker.conditionsLabel')}</h3>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                {result.possibleConditions.map((code) => (
                  <li key={code} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-brand-600" aria-hidden="true" />{t(`symptomChecker.condition_${code}`)}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-white p-4">
              <h3 className="font-extrabold text-slate-900">{t('symptomChecker.tipsLabel')}</h3>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                {result.careTips.map((code) => (
                  <li key={code} className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />{t(`symptomChecker.tip_${code}`)}</li>
                ))}
              </ul>
            </div>
          </div>

          {!result.callEmergency && (
            <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl bg-white p-4">
              <Stethoscope className="h-6 w-6 text-brand-600" aria-hidden="true" />
              <p className="text-sm font-bold text-slate-700">{t('symptomChecker.specialistLabel')}: {result.suggestedSpecialization}</p>
              <Link to={`/doctors?specialization=${encodeURIComponent(result.suggestedSpecialization)}`} className="btn-primary ml-auto">
                {t('symptomChecker.findDoctor')}
              </Link>
            </div>
          )}

          <p className="mt-5 flex items-start gap-2 text-sm text-slate-600">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            {t('symptomChecker.disclaimer')}
          </p>

          <button type="button" onClick={reset} className="btn-secondary mt-5">
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            {t('symptomChecker.startOver')}
          </button>
        </section>
      )}
    </div>
  );
}
