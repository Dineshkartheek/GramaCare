import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Stethoscope, UserPlus, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { languages } from '../i18n';
import { Alert, Field, Spinner } from '../components/UI';

const specialties = [
  'General Physician',
  'Pediatrics',
  'Gynecology',
  'Dermatology',
  'Cardiology',
  'Orthopedics',
  'ENT',
  'Diabetology',
];

const initialForm = {
  role: 'patient',
  name: '',
  phone: '',
  email: '',
  password: '',
  age: '',
  gender: 'female',
  village: '',
  district: '',
  language: 'en',
  specialization: 'General Physician',
  experienceYears: '',
  languages: 'en, hi',
  bio: '',
};

export default function Register() {
  const { t } = useTranslation();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const setField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setErrors({});
    try {
      await register(form);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const mapped = Object.fromEntries((err.details || []).map((item) => [item.field, item.message]));
      setErrors(mapped);
      setMessage(err.message || t('common.somethingWrong'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-gradient-to-b from-brand-50 to-white">
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="card">
          <h1 className="text-3xl font-extrabold text-slate-900">{t('auth.signupTitle')}</h1>
          <p className="mt-2 text-slate-600">{t('auth.signupSubtitle')}</p>

          {/* Large role toggle for low-literacy users */}
          <fieldset className="mt-6">
            <legend className="label">{t('auth.roleLabel')}</legend>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'patient', label: t('common.rolePatient'), icon: UserRound },
                { value: 'doctor', label: t('common.roleDoctor'), icon: Stethoscope },
              ].map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={form.role === value}
                  onClick={() => setField('role', value)}
                  className={`flex min-h-[56px] items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 font-extrabold transition ${
                    form.role === value
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          {form.role === 'doctor' && (
            <div className="mt-5">
              <Alert type="info">{t('auth.doctorNote')}</Alert>
            </div>
          )}

          {message && (
            <div className="mt-5">
              <Alert title={t('auth.validationFailed')}>{message}</Alert>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <Field id="name" label={t('auth.nameLabel')} error={errors.name}>
              <input id="name" className="input" autoComplete="name" placeholder={t('auth.namePlaceholder')} value={form.name} onChange={(e) => setField('name', e.target.value)} />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="phone" label={t('auth.phoneLabel')} error={errors.phone}>
                <input id="phone" className="input" type="tel" inputMode="numeric" autoComplete="tel" maxLength={10} placeholder={t('auth.phonePlaceholder')} value={form.phone} onChange={(e) => setField('phone', e.target.value)} />
              </Field>
              <Field id="email" label={t('auth.emailLabel')} error={errors.email}>
                <input id="email" className="input" type="email" autoComplete="email" placeholder={t('auth.emailPlaceholder')} value={form.email} onChange={(e) => setField('email', e.target.value)} />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <Field id="age" label={t('auth.ageLabel')} error={errors.age}>
                <input id="age" className="input" type="number" min="1" max="120" value={form.age} onChange={(e) => setField('age', e.target.value)} />
              </Field>
              <Field id="gender" label={t('auth.genderLabel')} error={errors.gender}>
                <select id="gender" className="input" value={form.gender} onChange={(e) => setField('gender', e.target.value)}>
                  <option value="female">{t('auth.genderFemale')}</option>
                  <option value="male">{t('auth.genderMale')}</option>
                  <option value="other">{t('auth.genderOther')}</option>
                </select>
              </Field>
              <Field id="language" label={t('auth.languageLabel')} error={errors.language}>
                <select id="language" className="input" value={form.language} onChange={(e) => setField('language', e.target.value)}>
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>{lang.label}</option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="village" label={t('auth.villageLabel')} error={errors.village}>
                <input id="village" className="input" autoComplete="address-level2" placeholder={t('auth.villagePlaceholder')} value={form.village} onChange={(e) => setField('village', e.target.value)} />
              </Field>
              <Field id="district" label={t('auth.districtLabel')} error={errors.district}>
                <input id="district" className="input" autoComplete="address-level1" placeholder={t('auth.districtPlaceholder')} value={form.district} onChange={(e) => setField('district', e.target.value)} />
              </Field>
            </div>

            {form.role === 'doctor' && (
              <div className="space-y-5 rounded-2xl border-2 border-brand-100 bg-brand-50/50 p-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field id="specialization" label={t('auth.specializationLabel')} error={errors.specialization}>
                    <select id="specialization" className="input" value={form.specialization} onChange={(e) => setField('specialization', e.target.value)}>
                      {specialties.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </Field>
                  <Field id="experienceYears" label={t('auth.experienceLabel')} error={errors.experienceYears}>
                    <input id="experienceYears" className="input" type="number" min="0" max="60" value={form.experienceYears} onChange={(e) => setField('experienceYears', e.target.value)} />
                  </Field>
                </div>
                <Field id="languages" label={t('auth.languagesSpokenLabel')} error={errors.languages} hint={t('auth.languagesSpokenPlaceholder')}>
                  <input id="languages" className="input" value={form.languages} onChange={(e) => setField('languages', e.target.value)} />
                </Field>
                <Field id="bio" label={t('auth.bioLabel')}>
                  <textarea id="bio" className="input" rows={3} placeholder={t('auth.bioPlaceholder')} value={form.bio} onChange={(e) => setField('bio', e.target.value)} />
                </Field>
              </div>
            )}

            <Field id="password" label={t('auth.passwordLabel')} error={errors.password} hint={t('auth.passwordHint')}>
              <input id="password" className="input" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setField('password', e.target.value)} />
            </Field>

            <button type="submit" className="btn-primary w-full text-lg" disabled={busy}>
              {busy ? <Spinner label={t('common.submitting')} /> : <><UserPlus className="h-5 w-5" aria-hidden="true" />{t('auth.signupButton')}</>}
            </button>
          </form>

          <p className="mt-6 text-center text-slate-600">
            {t('auth.haveAccount')}{' '}
            <Link to="/login" className="font-extrabold text-brand-700 underline">{t('common.login')}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
