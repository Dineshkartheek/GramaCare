import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Clock3, Plus, Save, Trash2 } from 'lucide-react';
import api from '../lib/api';
import useFetch from '../hooks/useFetch';
import { Alert, EmptyState, Spinner } from '../components/UI';

const DAYS = [0, 1, 2, 3, 4, 5, 6];
const DEFAULT_ROW = { dayOfWeek: 1, startTime: '09:00', endTime: '17:00' };
const toMinutes = (time) => {
  const [hours, minutes] = String(time).split(':').map(Number);
  return hours * 60 + minutes;
};

let nextKey = 1;
const withKeys = (rows) => rows.map((row) => ({ ...row, key: nextKey++ }));

export default function DoctorAvailability() {
  const { t } = useTranslation();
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const { data, loading, error: fetchError, reload } = useFetch(
    () => api.get('/doctors/me/availability').then((r) => r.data.data.availability),
    [],
  );

  // Seed the editor once the saved schedule arrives.
  useEffect(() => {
    if (data) setRows(withKeys(data.length ? data : [DEFAULT_ROW]));
  }, [data]);

  const changeRow = (key, field, value) => {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, [field]: field === 'dayOfWeek' ? Number(value) : value } : row)));
    setError('');
    setMessage('');
  };

  const validate = () => {
    if (!rows.length) return t('availability.emptyText');
    const byDay = new Map();
    for (const row of rows) {
      const start = toMinutes(row.startTime);
      const end = toMinutes(row.endTime);
      if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) return t('availability.timeError');
      const sameDay = byDay.get(row.dayOfWeek) || [];
      if (sameDay.some((other) => start < toMinutes(other.endTime) && toMinutes(other.startTime) < end)) {
        return t('availability.overlapError');
      }
      sameDay.push(row);
      byDay.set(row.dayOfWeek, sameDay);
    }
    return '';
  };

  const save = async (event) => {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      setMessage('');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await api.put('/doctors/me/availability', {
        slots: rows.map(({ dayOfWeek, startTime, endTime }) => ({ dayOfWeek, startTime, endTime })),
      });
      setMessage(t('availability.saved'));
      reload();
    } catch (err) {
      setError(err.message || t('availability.loadingError'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">{t('availability.title')}</h1>
      <p className="mt-2 text-lg text-slate-600">{t('availability.subtitle')}</p>
      <p className="mt-2 flex items-center gap-2 text-sm font-bold text-brand-700">
        <Clock3 className="h-5 w-5" aria-hidden="true" />
        {t('availability.note')}
      </p>

      {message && <div className="mt-6"><Alert type="success" onClose={() => setMessage('')}>{message}</Alert></div>}
      {error && <div className="mt-6"><Alert onClose={() => setError('')}>{error}</Alert></div>}

      {loading && <div className="mt-8 flex justify-center text-brand-700"><Spinner label={t('common.loading')} /></div>}
      {!loading && fetchError && (
        <div className="mt-7"><Alert title={t('availability.loadingError')}>{fetchError.message}</Alert></div>
      )}

      {!loading && !fetchError && (
        <form onSubmit={save} className="card mt-7 space-y-5">
          {rows.length === 0 && (
            <EmptyState title={t('availability.emptyTitle')} text={t('availability.emptyText')} />
          )}

          {rows.map((row) => (
            <div key={row.key} className="grid gap-4 rounded-xl border-2 border-slate-100 p-4 sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:items-end">
              <div>
                <label className="label" htmlFor={`day-${row.key}`}>{t('availability.dayLabel')}</label>
                <select id={`day-${row.key}`} className="input" value={row.dayOfWeek} onChange={(e) => changeRow(row.key, 'dayOfWeek', e.target.value)}>
                  {DAYS.map((day) => <option key={day} value={day}>{t(`availability.day_${day}`)}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor={`start-${row.key}`}>{t('availability.startTime')}</label>
                <input id={`start-${row.key}`} type="time" className="input" value={row.startTime} onChange={(e) => changeRow(row.key, 'startTime', e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor={`end-${row.key}`}>{t('availability.endTime')}</label>
                <input id={`end-${row.key}`} type="time" className="input" value={row.endTime} onChange={(e) => changeRow(row.key, 'endTime', e.target.value)} />
              </div>
              <button type="button" onClick={() => setRows((current) => current.filter((item) => item.key !== row.key))} className="btn min-h-[48px] px-3 text-red-600 hover:bg-red-50" aria-label={`${t('availability.remove')} ${t(`availability.day_${row.dayOfWeek}`)}`}>
                <Trash2 className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          ))}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={() => setRows((current) => [...current, { ...DEFAULT_ROW, key: nextKey++ }])} className="btn-secondary flex-1">
              <Plus className="h-5 w-5" aria-hidden="true" />
              {t('availability.addSlot')}
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={busy}>
              {busy ? <Spinner label={t('common.submitting')} /> : <><Save className="h-5 w-5" aria-hidden="true" />{t('availability.save')}</>}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
