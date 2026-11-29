import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, CalendarDays, Check, Clock3, Stethoscope } from 'lucide-react';
import api from '../lib/api';
import useFetch from '../hooks/useFetch';
import { formatDate, formatTime, initials, localDateString } from '../lib/format';
import { Alert, EmptyState, Field, Spinner } from '../components/UI';

export default function BookAppointment() {
  const { t } = useTranslation();
  const { doctorId } = useParams();
  const navigate = useNavigate();

  const [date, setDate] = useState(localDateString(1)); // tomorrow by default
  const [timeSlot, setTimeSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const doctorFetch = useFetch(
    () => api.get(`/doctors/${doctorId}`).then((r) => r.data.data.doctor),
    [doctorId],
  );
  const slotsFetch = useFetch(
    () => api.get(`/doctors/${doctorId}/slots`, { params: { date } }).then((r) => r.data.data.slots),
    [doctorId, date],
  );

  // Clear a stale selection whenever the date changes.
  useEffect(() => setTimeSlot(''), [date]);

  const submit = async (event) => {
    event.preventDefault();
    if (!timeSlot) return;
    setBusy(true);
    setError('');
    try {
      await api.post('/appointments', { doctorId: Number(doctorId), date, timeSlot, notes });
      navigate('/appointments', { state: { success: t('booking.success') } });
    } catch (err) {
      setError(err.message || t('common.somethingWrong'));
      slotsFetch.reload(); // refresh availability in case another patient booked it
      setTimeSlot('');
    } finally {
      setBusy(false);
    }
  };

  const doctor = doctorFetch.data;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link to="/doctors" className="inline-flex items-center gap-1 font-bold text-brand-700 hover:underline">
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        {t('booking.back')}
      </Link>

      <h1 className="mt-5 text-3xl font-extrabold text-slate-900 sm:text-4xl">{t('booking.title')}</h1>
      <p className="mt-2 text-lg text-slate-600">{t('booking.subtitle')}</p>

      {doctorFetch.loading && <div className="mt-8 flex justify-center text-brand-700"><Spinner label={t('common.loading')} /></div>}

      {!doctorFetch.loading && doctorFetch.error && (
        <div className="mt-7"><Alert title={t('doctors.loadingError')}>{doctorFetch.error.message}</Alert></div>
      )}

      {doctor && (
        <>
          <div className="card mt-7 flex flex-wrap items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-xl font-extrabold text-brand-700" aria-hidden="true">
              {initials(doctor.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold uppercase tracking-wide text-brand-600">{t('booking.doctorLabel')}</p>
              <h2 className="text-xl font-extrabold text-slate-900">{doctor.name}</h2>
              <p className="flex items-center gap-1.5 text-sm text-slate-600">
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
                {doctor.specialization} · {doctor.experienceYears} {t('doctors.yearsExperience')}
              </p>
            </div>
          </div>

          <form onSubmit={submit} className="card mt-6 space-y-6">
            <Field id="appointment-date" label={t('booking.dateLabel')}>
              <input
                id="appointment-date"
                type="date"
                className="input"
                value={date}
                min={localDateString()}
                max={localDateString(90)}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </Field>

            <fieldset>
              <legend className="label">{t('booking.slotsLabel')}</legend>
              {slotsFetch.loading && <Spinner label={t('common.loading')} className="text-brand-700" />}
              {!slotsFetch.loading && slotsFetch.error && (
                <Alert title={t('booking.loadingError')}>
                  {slotsFetch.error.message}
                  <button type="button" onClick={slotsFetch.reload} className="mt-2 block font-extrabold underline">{t('common.retry')}</button>
                </Alert>
              )}
              {!slotsFetch.loading && !slotsFetch.error && slotsFetch.data?.length === 0 && (
                <EmptyState title={t('booking.noSlotsTitle')} text={t('booking.noSlotsText')} />
              )}
              {!slotsFetch.loading && !slotsFetch.error && slotsFetch.data?.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {slotsFetch.data.map((slot) => (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.available}
                      aria-pressed={timeSlot === slot.time}
                      onClick={() => { setTimeSlot(slot.time); setError(''); }}
                      className={`flex min-h-[56px] items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 font-bold transition ${
                        !slot.available
                          ? 'cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 line-through'
                          : timeSlot === slot.time
                            ? 'border-brand-600 bg-brand-600 text-white'
                            : 'border-brand-200 bg-white text-brand-800 hover:border-brand-500 hover:bg-brand-50'
                      }`}
                    >
                      {timeSlot === slot.time ? <Check className="h-4 w-4" aria-hidden="true" /> : <Clock3 className="h-4 w-4" aria-hidden="true" />}
                      {formatTime(slot.time)}
                    </button>
                  ))}
                </div>
              )}
              {timeSlot && (
                <p className="mt-3 flex items-center gap-2 font-bold text-brand-700">
                  <CalendarDays className="h-5 w-5" aria-hidden="true" />
                  {t('booking.selectedLabel')}: {formatDate(date)} · {formatTime(timeSlot)}
                </p>
              )}
            </fieldset>

            <Field id="notes" label={t('booking.notesLabel')}>
              <textarea id="notes" className="input" rows={3} maxLength={500} placeholder={t('booking.notesPlaceholder')} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>

            {error && <Alert title={t('appointments.actionError')}>{error}</Alert>}

            <button type="submit" className="btn-primary w-full text-lg" disabled={!timeSlot || busy}>
              {busy ? <Spinner label={t('common.submitting')} /> : t('booking.confirm')}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
