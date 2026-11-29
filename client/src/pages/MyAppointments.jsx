import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarDays, Clock3, MessageCircle, Stethoscope, UserRound, Video } from 'lucide-react';
import api from '../lib/api';
import useFetch from '../hooks/useFetch';
import { formatDate, formatTime } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { Alert, EmptyState, Spinner } from '../components/UI';

const FILTERS = [
  { key: 'all', statuses: null },
  { key: 'upcoming', statuses: ['pending', 'confirmed'] },
  { key: 'completed', statuses: ['completed'] },
  { key: 'cancelled', statuses: ['cancelled'] },
];

const BADGE_STYLES = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-brand-100 text-brand-800',
  completed: 'bg-blue-100 text-blue-800',
  cancelled: 'bg-slate-200 text-slate-600',
};

function AppointmentCard({ appointment, onUpdate, busy }) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const isDoctor = user.role === 'doctor';
  const person = isDoctor ? appointment.patient : appointment.doctor;
  const canCancel = appointment.status === 'pending' || appointment.status === 'confirmed';

  return (
    <article className="card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${isDoctor ? 'bg-blue-100 text-blue-700' : 'bg-brand-100 text-brand-700'}`}>
            {isDoctor ? <UserRound className="h-6 w-6" aria-hidden="true" /> : <Stethoscope className="h-6 w-6" aria-hidden="true" />}
          </span>
          <div>
            <p className="text-sm text-slate-500">{isDoctor ? t('appointments.patient') : t('appointments.withDoctor')}</p>
            <h2 className="text-lg font-extrabold text-slate-900">{person.name}</h2>
            {!isDoctor && <p className="text-sm text-slate-600">{appointment.doctor.specialization}</p>}
          </div>
        </div>
        <span className={`badge ${BADGE_STYLES[appointment.status] || BADGE_STYLES.pending}`}>
          {t(`appointments.status${appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}`)}
        </span>
      </div>

      <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
        <p className="flex items-center gap-2 font-bold text-slate-700">
          <CalendarDays className="h-5 w-5 text-brand-600" aria-hidden="true" />
          {formatDate(appointment.date, i18n.language)}
        </p>
        <p className="flex items-center gap-2 font-bold text-slate-700">
          <Clock3 className="h-5 w-5 text-brand-600" aria-hidden="true" />
          {formatTime(appointment.timeSlot)}
        </p>
      </div>

      {appointment.notes && (
        <p className="mt-4 flex items-start gap-2 text-sm text-slate-600">
          <MessageCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {appointment.notes}
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        {isDoctor && appointment.status === 'pending' && (
          <>
            <button type="button" className="btn-primary flex-1" disabled={busy} onClick={() => onUpdate(appointment.id, 'confirmed', 'confirmSuccess')}>
              {t('appointments.confirm')}
            </button>
            <button type="button" className="btn-secondary flex-1" disabled={busy} onClick={() => onUpdate(appointment.id, 'cancelled', 'declineSuccess')}>
              {t('appointments.decline')}
            </button>
          </>
        )}
        {isDoctor && appointment.status === 'confirmed' && (
          <button type="button" className="btn-secondary flex-1" disabled={busy} onClick={() => onUpdate(appointment.id, 'completed', 'completeSuccess')}>
            {t('appointments.complete')}
          </button>
        )}

        {appointment.status === 'confirmed' && (
          <Link to={`/appointments/${appointment.id}/video`} className="btn-primary flex-1">
            <Video className="h-5 w-5" aria-hidden="true" />
            {t('appointments.joinCall')}
          </Link>
        )}
        {!isDoctor && appointment.status === 'pending' && (
          <p className="w-full rounded-lg bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800">{t('appointments.joinSoon')}</p>
        )}

        {!isDoctor && canCancel && (
          <button
            type="button"
            className="btn-secondary flex-1 border-red-300 text-red-700 hover:bg-red-50"
            disabled={busy}
            onClick={() => {
              if (window.confirm(t('appointments.cancelConfirm'))) onUpdate(appointment.id, 'cancelled', 'cancelSuccess');
            }}
          >
            {t('appointments.cancel')}
          </button>
        )}
      </div>
    </article>
  );
}

export default function MyAppointments() {
  const { t } = useTranslation();
  const location = useLocation();
  const [filter, setFilter] = useState('all');
  const [message, setMessage] = useState(location.state?.success || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const { data, loading, error: fetchError, reload } = useFetch(
    () => api.get('/appointments').then((r) => r.data.data.appointments),
    [],
  );

  const update = async (id, status, messageKey) => {
    setBusy(true);
    setError('');
    try {
      await api.patch(`/appointments/${id}/status`, { status });
      setMessage(t(`appointments.${messageKey}`));
      reload();
    } catch (err) {
      setError(err.message || t('appointments.actionError'));
    } finally {
      setBusy(false);
    }
  };

  const activeFilter = FILTERS.find((item) => item.key === filter);
  const appointments = (data || []).filter((item) => !activeFilter.statuses || activeFilter.statuses.includes(item.status));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">{t('appointments.title')}</h1>
      <p className="mt-2 text-lg text-slate-600">{t('appointments.subtitle')}</p>

      {message && <div className="mt-6"><Alert type="success" onClose={() => setMessage('')}>{message}</Alert></div>}
      {error && <div className="mt-6"><Alert onClose={() => setError('')}>{error}</Alert></div>}

      <div className="mt-7 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label={t('appointments.title')}>
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={filter === item.key}
            onClick={() => setFilter(item.key)}
            className={`min-h-[48px] whitespace-nowrap rounded-xl px-5 py-2 font-bold ${filter === item.key ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-brand-50'}`}
          >
            {t(`appointments.${item.key}`)}
          </button>
        ))}
      </div>

      {loading && <div className="mt-8 flex justify-center text-brand-700"><Spinner label={t('common.loading')} /></div>}
      {!loading && fetchError && (
        <div className="mt-7"><Alert title={t('common.somethingWrong')}>{fetchError.message}</Alert></div>
      )}
      {!loading && !fetchError && appointments.length === 0 && (
        <div className="mt-7">
          <EmptyState
            title={data?.length ? t('appointments.emptyFilteredTitle') : t('appointments.emptyTitle')}
            text={data?.length ? t('appointments.emptyFilteredText') : t('appointments.emptyText')}
            action={!data?.length && <Link to="/doctors" className="btn-primary">{t('nav.findDoctors')}</Link>}
          />
        </div>
      )}
      {!loading && !fetchError && appointments.length > 0 && (
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {appointments.map((appointment) => (
            <AppointmentCard key={appointment.id} appointment={appointment} onUpdate={update} busy={busy} />
          ))}
        </div>
      )}
    </div>
  );
}
