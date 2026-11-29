import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import api from '../lib/api';
import useFetch from '../hooks/useFetch';
import { formatDate, formatTime } from '../lib/format';
import { Alert, EmptyState, Field, Spinner } from '../components/UI';

const EMPTY_MEDICINE = { name: '', dosage: '', duration: '' };

export default function WritePrescription() {
  const { t, i18n } = useTranslation();
  const { id } = useParams(); // present when editing an existing prescription
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const editing = Boolean(id);

  const [appointmentId, setAppointmentId] = useState(searchParams.get('appointmentId') || '');
  const [diagnosis, setDiagnosis] = useState('');
  const [medicines, setMedicines] = useState([{ ...EMPTY_MEDICINE }]);
  const [advice, setAdvice] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const appointments = useFetch(
    () => (editing ? Promise.resolve([]) : api.get('/appointments').then((r) => r.data.data.appointments)),
    [editing],
  );
  const existing = useFetch(
    () => (editing ? api.get(`/prescriptions/${id}`).then((r) => r.data.data.prescription) : Promise.resolve(null)),
    [id, editing],
  );

  useEffect(() => {
    if (!existing.data) return;
    setDiagnosis(existing.data.diagnosis || '');
    setMedicines(existing.data.medicines?.length ? existing.data.medicines : [{ ...EMPTY_MEDICINE }]);
    setAdvice(existing.data.advice || '');
    setFollowUpDate(existing.data.followUpDate || '');
    setAppointmentId(String(existing.data.appointmentId || ''));
  }, [existing.data]);

  const changeMedicine = (index, field, value) => {
    setMedicines((current) => current.map((row, position) => (position === index ? { ...row, [field]: value } : row)));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!diagnosis.trim() || medicines.some((row) => !row.name.trim() || !row.dosage.trim() || !row.duration.trim())) {
      setError(t('prescriptions.actionError'));
      return;
    }

    setBusy(true);
    try {
      const payload = {
        diagnosis: diagnosis.trim(),
        medicines: medicines.map((row) => ({ name: row.name.trim(), dosage: row.dosage.trim(), duration: row.duration.trim() })),
        advice: advice.trim(),
        followUpDate: followUpDate || null,
      };
      if (editing) {
        await api.put(`/prescriptions/${id}`, payload);
        navigate('/prescriptions', { state: { success: t('prescriptions.updated') } });
      } else {
        await api.post('/prescriptions', { ...payload, appointmentId: Number(appointmentId) });
        navigate('/prescriptions', { state: { success: t('prescriptions.created') } });
      }
    } catch (err) {
      setError(err.message || t('prescriptions.actionError'));
    } finally {
      setBusy(false);
    }
  };

  const available = (appointments.data || []).filter((a) => ['confirmed', 'completed'].includes(a.status));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link to="/prescriptions" className="inline-flex items-center gap-1 font-bold text-brand-700 hover:underline">
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        {t('prescriptions.back')}
      </Link>

      <h1 className="mt-5 text-3xl font-extrabold text-slate-900 sm:text-4xl">
        {editing ? t('prescriptions.edit') : t('prescriptions.new')}
      </h1>

      {existing.loading && <div className="mt-8 flex justify-center text-brand-700"><Spinner label={t('common.loading')} /></div>}
      {existing.error && <div className="mt-7"><Alert title={t('prescriptions.loadingError')}>{existing.error.message}</Alert></div>}

      {!existing.loading && !existing.error && (
        <form onSubmit={submit} className="card mt-7 space-y-6">
          {!editing && (
            <Field id="rx-appointment" label={t('prescriptions.selectAppointment')}>
              <select id="rx-appointment" className="input" value={appointmentId} onChange={(e) => setAppointmentId(e.target.value)} required>
                <option value="">—</option>
                {available.map((appointment) => (
                  <option key={appointment.id} value={appointment.id}>
                    {appointment.patient.name} · {formatDate(appointment.date, i18n.language)} · {formatTime(appointment.timeSlot)}
                  </option>
                ))}
              </select>
              {available.length === 0 && <p className="mt-2 text-sm font-bold text-amber-700">{t('prescriptions.noAppointments')}</p>}
            </Field>
          )}

          <Field id="rx-diagnosis" label={t('prescriptions.diagnosis')}>
            <input id="rx-diagnosis" className="input" maxLength={500} placeholder={t('prescriptions.diagnosisPlaceholder')} value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} required />
          </Field>

          <fieldset>
            <legend className="label">{t('prescriptions.medicines')}</legend>
            <div className="space-y-4">
              {medicines.map((row, index) => (
                <div key={index} className="grid gap-3 rounded-xl border-2 border-slate-100 p-4 sm:grid-cols-[1fr_1.4fr_1fr_auto] sm:items-end">
                  <Field id={`medicine-name-${index}`} label={`${t('prescriptions.medicineName')} ${index + 1}`}>
                    <input id={`medicine-name-${index}`} className="input" value={row.name} onChange={(e) => changeMedicine(index, 'name', e.target.value)} required />
                  </Field>
                  <Field id={`medicine-dosage-${index}`} label={t('prescriptions.dosage')}>
                    <input id={`medicine-dosage-${index}`} className="input" value={row.dosage} onChange={(e) => changeMedicine(index, 'dosage', e.target.value)} required />
                  </Field>
                  <Field id={`medicine-duration-${index}`} label={t('prescriptions.duration')}>
                    <input id={`medicine-duration-${index}`} className="input" value={row.duration} onChange={(e) => changeMedicine(index, 'duration', e.target.value)} required />
                  </Field>
                  <button
                    type="button"
                    aria-label={`${t('prescriptions.removeMedicine')} ${index + 1}`}
                    onClick={() => setMedicines((current) => (current.length === 1 ? current : current.filter((_, position) => position !== index)))}
                    className="btn min-h-[48px] px-3 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setMedicines((current) => [...current, { ...EMPTY_MEDICINE }])} className="btn-secondary mt-4">
              <Plus className="h-5 w-5" aria-hidden="true" />
              {t('prescriptions.addMedicine')}
            </button>
          </fieldset>

          <Field id="rx-advice" label={t('prescriptions.advice')}>
            <textarea id="rx-advice" className="input" rows={3} maxLength={1000} placeholder={t('prescriptions.advicePlaceholder')} value={advice} onChange={(e) => setAdvice(e.target.value)} />
          </Field>

          <Field id="rx-followup" label={t('prescriptions.followUpDate')}>
            <input id="rx-followup" type="date" className="input" min={new Date().toISOString().slice(0, 10)} value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
          </Field>

          {error && <Alert onClose={() => setError('')}>{error}</Alert>}

          <button type="submit" className="btn-primary w-full text-lg" disabled={busy || (!editing && !appointmentId)}>
            {busy ? <Spinner label={t('common.submitting')} /> : t('prescriptions.create')}
          </button>
        </form>
      )}

      {!editing && !existing.loading && available.length === 0 && !appointments.loading && (
        <div className="mt-6"><EmptyState title={t('prescriptions.noAppointments')} /></div>
      )}
    </div>
  );
}
