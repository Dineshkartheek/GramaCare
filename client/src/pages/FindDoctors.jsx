import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarPlus, MapPin, Search, Stethoscope } from 'lucide-react';
import api from '../lib/api';
import useFetch, { useDebouncedValue } from '../hooks/useFetch';
import { languages } from '../i18n';
import { initials } from '../lib/format';
import { Alert, EmptyState, Field, Spinner } from '../components/UI';

const FALLBACK_SPECIALTIES = [
  'General Physician', 'Pediatrics', 'Gynecology', 'Dermatology',
  'Cardiology', 'Orthopedics', 'ENT', 'Diabetology',
];

function DoctorCard({ doctor }) {
  const { t } = useTranslation();
  return (
    <article className="card flex flex-col gap-4">
      <div className="flex items-start gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-xl font-extrabold text-brand-700" aria-hidden="true">
          {initials(doctor.name)}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-extrabold text-slate-900">{doctor.name}</h2>
          <p className="flex items-center gap-1.5 text-sm font-bold text-brand-700">
            <Stethoscope className="h-4 w-4" aria-hidden="true" />
            {doctor.specialization}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {doctor.experienceYears} {t('doctors.yearsExperience')}
          </p>
        </div>
      </div>

      {doctor.bio && <p className="line-clamp-2 text-sm text-slate-600">{doctor.bio}</p>}

      <div className="flex flex-wrap gap-2 text-sm">
        <span className="badge bg-slate-100 text-slate-700">
          <MapPin className="h-4 w-4" aria-hidden="true" />
          {doctor.village}{doctor.district ? `, ${doctor.district}` : ''}
        </span>
        {doctor.languages.split(',').map((code) => {
          const clean = code.trim().toLowerCase();
          const label = languages.find((item) => item.code === clean)?.label || clean.toUpperCase();
          return <span key={clean} className="badge bg-brand-50 text-brand-700">{label}</span>;
        })}
      </div>

      <Link to={`/doctors/${doctor.id}/book`} className="btn-primary mt-auto w-full">
        <CalendarPlus className="h-5 w-5" aria-hidden="true" />
        {t('doctors.book')}
      </Link>
    </article>
  );
}

export default function FindDoctors() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [specialization, setSpecialization] = useState(searchParams.get('specialization') || '');
  const [language, setLanguage] = useState(searchParams.get('language') || '');
  const debouncedSearch = useDebouncedValue(search);

  const { data, loading, error, reload } = useFetch(
    () => api.get('/doctors', { params: { search: debouncedSearch, specialization, language } }).then((r) => r.data.data.doctors),
    [debouncedSearch, specialization, language],
  );
  const specialties = useFetch(
    () => api.get('/doctors/specializations').then((r) => r.data.data.specializations),
    [],
  );

  const clearFilters = () => {
    setSearch('');
    setSpecialization('');
    setLanguage('');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">{t('doctors.title')}</h1>
      <p className="mt-2 text-lg text-slate-600">{t('doctors.subtitle')}</p>

      <div className="card mt-7 grid gap-4 sm:grid-cols-3">
        <Field id="doctor-search" label={t('doctors.searchLabel')}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input id="doctor-search" className="input pl-10" placeholder={t('doctors.searchPlaceholder')} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </Field>
        <Field id="specialization" label={t('doctors.specializationLabel')}>
          <select id="specialization" className="input" value={specialization} onChange={(e) => setSpecialization(e.target.value)}>
            <option value="">{t('doctors.allSpecializations')}</option>
            {(specialties.data || FALLBACK_SPECIALTIES).map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </Field>
        <Field id="doctor-language" label={t('doctors.languageLabel')}>
          <select id="doctor-language" className="input" value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="">{t('doctors.anyLanguage')}</option>
            {languages.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
          </select>
        </Field>
      </div>

      <div className="mt-7 flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-slate-600">
          {data ? `${data.length} ${t('doctors.resultCount')}` : ''}
        </p>
        {(search || specialization || language) && (
          <button type="button" onClick={clearFilters} className="text-sm font-bold text-brand-700 underline">
            {t('doctors.clearFilters')}
          </button>
        )}
      </div>

      {loading && (
        <div className="mt-8 flex justify-center text-brand-700">
          <Spinner label={t('common.loading')} />
        </div>
      )}

      {!loading && error && (
        <div className="mt-7">
          <Alert title={t('doctors.loadingError')}>
            {error.message}
            <button type="button" onClick={reload} className="mt-2 block font-extrabold underline">{t('common.retry')}</button>
          </Alert>
        </div>
      )}

      {!loading && !error && data?.length === 0 && (
        <div className="mt-7">
          <EmptyState title={t('doctors.emptyTitle')} text={t('doctors.emptyText')} action={<button type="button" onClick={clearFilters} className="btn-secondary">{t('doctors.clearFilters')}</button>} />
        </div>
      )}

      {!loading && !error && data?.length > 0 && (
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((doctor) => <DoctorCard key={doctor.id} doctor={doctor} />)}
        </div>
      )}
    </div>
  );
}
