import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, FileText, Trash2, UploadCloud } from 'lucide-react';
import api from '../lib/api';
import useFetch from '../hooks/useFetch';
import { downloadFromApi } from '../lib/download';
import { formatBytes, formatDate } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { Alert, EmptyState, Field, Spinner } from '../components/UI';

export default function Reports() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const isPatient = user.role === 'patient';

  const [file, setFile] = useState(null);
  const [description, setDescription] = useState('');
  const [appointmentId, setAppointmentId] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const { data, loading, error: fetchError, reload } = useFetch(
    () => api.get('/reports').then((r) => r.data.data.reports),
    [],
  );
  const appointments = useFetch(
    () => (isPatient ? api.get('/appointments').then((r) => r.data.data.appointments) : Promise.resolve([])),
    [isPatient],
  );

  const upload = async (event) => {
    event.preventDefault();
    if (!file) return;
    const form = new FormData();
    form.append('report', file);
    if (description.trim()) form.append('description', description.trim());
    if (appointmentId) form.append('appointmentId', appointmentId);

    setBusy(true);
    setError('');
    setMessage('');
    try {
      await api.post('/reports', form);
      setMessage(t('reports.uploaded'));
      setFile(null);
      setDescription('');
      setAppointmentId('');
      event.target.reset();
      reload();
    } catch (err) {
      setError(err.message || t('reports.actionError'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm(t('reports.deleteConfirm'))) return;
    setError('');
    try {
      await api.delete(`/reports/${id}`);
      setMessage(t('reports.deleted'));
      reload();
    } catch (err) {
      setError(err.message || t('reports.actionError'));
    }
  };

  const grab = async (report) => {
    try {
      await downloadFromApi(`/reports/${report.id}/file`, report.originalName || 'report');
    } catch (err) {
      setError(err.message || t('reports.actionError'));
    }
  };

  const linkedAppointments = (appointments.data || []).filter((a) => a.status !== 'cancelled');

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">{t('reports.title')}</h1>
      <p className="mt-2 text-lg text-slate-600">{t('reports.subtitle')}</p>

      {message && <div className="mt-6"><Alert type="success" onClose={() => setMessage('')}>{message}</Alert></div>}
      {error && <div className="mt-6"><Alert onClose={() => setError('')}>{error}</Alert></div>}

      {isPatient ? (
        <form onSubmit={upload} className="card mt-7 space-y-5">
          <h2 className="text-xl font-extrabold text-slate-900">{t('reports.uploadTitle')}</h2>
          <Field id="report-file" label={t('reports.fileLabel')} hint={t('reports.fileHint')}>
            <input
              id="report-file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              className="input"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
              required
            />
          </Field>
          <Field id="report-description" label={t('reports.descriptionLabel')}>
            <input
              id="report-description"
              className="input"
              placeholder={t('reports.descriptionPlaceholder')}
              maxLength={500}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </Field>
          <Field id="report-appointment" label={t('reports.appointmentLabel')}>
            <select id="report-appointment" className="input" value={appointmentId} onChange={(event) => setAppointmentId(event.target.value)}>
              <option value="">{t('reports.noAppointment')}</option>
              {linkedAppointments.map((appointment) => (
                <option key={appointment.id} value={appointment.id}>
                  {formatDate(appointment.date, i18n.language)} · {appointment.doctor.name}
                </option>
              ))}
            </select>
          </Field>
          <button type="submit" className="btn-primary w-full sm:w-auto" disabled={!file || busy}>
            {busy ? <Spinner label={t('reports.uploading')} /> : <><UploadCloud className="h-5 w-5" aria-hidden="true" />{t('reports.upload')}</>}
          </button>
        </form>
      ) : (
        <div className="mt-7"><Alert type="info">{t('reports.doctorNote')}</Alert></div>
      )}

      <h2 className="mt-10 text-xl font-extrabold text-slate-900">{t('reports.title')}</h2>

      {loading && <div className="mt-6 flex justify-center text-brand-700"><Spinner label={t('common.loading')} /></div>}
      {!loading && fetchError && <div className="mt-6"><Alert title={t('reports.loadingError')}>{fetchError.message}</Alert></div>}
      {!loading && !fetchError && data?.length === 0 && (
        <div className="mt-6"><EmptyState title={t('reports.emptyTitle')} text={t('reports.emptyText')} /></div>
      )}

      {!loading && !fetchError && data?.length > 0 && (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {data.map((report) => (
            <li key={report.id} className="card space-y-3">
              <div className="flex items-start gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                  <FileText className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-extrabold text-slate-900">{report.originalName || t('reports.title')}</h3>
                  <p className="text-sm text-slate-500">
                    {t('reports.uploadedOn')} {formatDate(report.uploadedAt?.slice(0, 10), i18n.language)}
                    {report.fileSize ? ` · ${formatBytes(report.fileSize)}` : ''}
                  </p>
                </div>
              </div>
              {report.description && <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{report.description}</p>}
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => grab(report)} className="btn-primary flex-1">
                  <Download className="h-5 w-5" aria-hidden="true" />
                  {t('reports.download')}
                </button>
                {isPatient && (
                  <button type="button" onClick={() => remove(report.id)} className="btn-secondary border-red-300 text-red-700 hover:bg-red-50">
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                    {t('reports.delete')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
