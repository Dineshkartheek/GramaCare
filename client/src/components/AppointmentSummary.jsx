import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarDays, CheckCircle2, Clock3 } from 'lucide-react';
import api from '../lib/api';
import useFetch from '../hooks/useFetch';
import { formatDate, formatTime } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { Alert, Spinner } from './UI';

/** Compact appointment overview shown on the role dashboards. */
export default function AppointmentSummary() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(
    () => api.get('/appointments').then((r) => r.data.data.appointments),
    [],
  );

  if (user.role === 'admin') return null;

  if (loading) {
    return <div className="card mt-8 flex justify-center text-brand-700"><Spinner label={t('common.loading')} /></div>;
  }
  if (error) {
    return (
      <div className="mt-8">
        <Alert title={t('common.somethingWrong')}>
          {error.message}
          <button type="button" onClick={reload} className="mt-2 block font-extrabold underline">{t('common.retry')}</button>
        </Alert>
      </div>
    );
  }

  const appointments = data || [];
  const counts = {
    upcoming: appointments.filter((a) => ['pending', 'confirmed'].includes(a.status)).length,
    pending: appointments.filter((a) => a.status === 'pending').length,
    completed: appointments.filter((a) => a.status === 'completed').length,
  };
  const next = appointments
    .filter((a) => ['pending', 'confirmed'].includes(a.status))
    .sort((a, b) => `${a.date}${a.timeSlot}`.localeCompare(`${b.date}${b.timeSlot}`))
    .slice(0, 3);

  const tiles = [
    { key: 'upcomingCount', value: counts.upcoming, icon: CalendarDays, color: 'text-brand-700' },
    ...(user.role === 'doctor'
      ? [{ key: 'pendingCount', value: counts.pending, icon: Clock3, color: 'text-amber-600' }]
      : []),
    { key: 'completedCount', value: counts.completed, icon: CheckCircle2, color: 'text-blue-600' },
  ];

  return (
    <section className="card mt-8">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {tiles.map(({ key, value, icon: Icon, color }) => (
          <div key={key} className="rounded-xl bg-slate-50 p-4 text-center">
            <Icon className={`mx-auto h-6 w-6 ${color}`} aria-hidden="true" />
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{value}</p>
            <p className="text-xs font-bold text-slate-500">{t(`dashboard.${key}`)}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold text-slate-900">{t('dashboard.nextAppointments')}</h2>
        <Link to="/appointments" className="text-sm font-bold text-brand-700 underline">{t('dashboard.viewAppointments')}</Link>
      </div>

      {next.length === 0 ? (
        <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">{t('dashboard.noAppointments')}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {next.map((appointment) => (
            <li key={appointment.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-slate-100 p-3 text-sm">
              <span className="font-bold text-slate-800">
                {user.role === 'doctor' ? appointment.patient.name : appointment.doctor.name}
              </span>
              <span className="text-slate-600">
                {formatDate(appointment.date, i18n.language)} · {formatTime(appointment.timeSlot)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
