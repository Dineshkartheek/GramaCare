import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Download, FileHeart, Pencil, Plus } from 'lucide-react';
import api from '../lib/api';
import useFetch from '../hooks/useFetch';
import { downloadFromApi } from '../lib/download';
import { formatDate } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { Alert, EmptyState, Spinner } from '../components/UI';

export default function Prescriptions() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const location = useLocation();
  const isDoctor = user.role === 'doctor';
  const [message, setMessage] = useState(location.state?.success || '');
  const [error, setError] = useState('');

  const { data, loading, error: fetchError } = useFetch(
    () => api.get('/prescriptions').then((r) => r.data.data.prescriptions),
    [],
  );

  const grab = async (prescription) => {
    try {
      await downloadFromApi(`/prescriptions/${prescription.id}/pdf`, `prescription-${prescription.id}.pdf`);
    } catch (err) {
      setError(err.message || t('prescriptions.actionError'));
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">{t('prescriptions.title')}</h1>
          <p className="mt-2 text-lg text-slate-600">{t('prescriptions.subtitle')}</p>
        </div>
        {isDoctor && (
          <Link to="/prescriptions/new" className="btn-primary">
            <Plus className="h-5 w-5" aria-hidden="true" />
            {t('prescriptions.new')}
          </Link>
        )}
      </div>

      {message && <div className="mt-6"><Alert type="success" onClose={() => setMessage('')}>{message}</Alert></div>}
      {error && <div className="mt-6"><Alert onClose={() => setError('')}>{error}</Alert></div>}

      {loading && <div className="mt-8 flex justify-center text-brand-700"><Spinner label={t('common.loading')} /></div>}
      {!loading && fetchError && <div className="mt-7"><Alert title={t('prescriptions.loadingError')}>{fetchError.message}</Alert></div>}
      {!loading && !fetchError && data?.length === 0 && (
        <div className="mt-7"><EmptyState title={t('prescriptions.emptyTitle')} text={t('prescriptions.emptyText')} /></div>
      )}

      {!loading && !fetchError && data?.length > 0 && (
        <ul className="mt-7 grid gap-5 md:grid-cols-2">
          {data.map((prescription) => (
            <li key={prescription.id} className="card flex flex-col">
              <div className="flex items-start gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                  <FileHeart className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-extrabold text-slate-900">{prescription.diagnosis}</h2>
                  <p className="text-sm text-slate-500">
                    {t('prescriptions.forPatient')}: {isDoctor ? prescription.patientName : prescription.doctorName}
                  </p>
                  <p className="text-sm text-slate-500">
                    {t('prescriptions.issuedOn')} {formatDate(prescription.createdAt?.slice(0, 10), i18n.language)}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-extrabold text-slate-700">{t('prescriptions.medicines')}</p>
                <ul className="mt-2 space-y-1 text-sm text-slate-600">
                  {prescription.medicines.map((medicine, index) => (
                    <li key={index}>
                      <strong>{medicine.name}</strong> — {medicine.dosage} · {medicine.duration}
                    </li>
                  ))}
                </ul>
                {prescription.advice && <p className="mt-3 text-sm text-slate-600">{prescription.advice}</p>}
                {prescription.followUpDate && (
                  <p className="mt-2 text-sm font-bold text-brand-700">
                    {t('prescriptions.followUpDate')}: {formatDate(prescription.followUpDate, i18n.language)}
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" onClick={() => grab(prescription)} className="btn-primary flex-1">
                  <Download className="h-5 w-5" aria-hidden="true" />
                  {t('prescriptions.download')}
                </button>
                {isDoctor && (
                  <Link to={`/prescriptions/${prescription.id}/edit`} className="btn-secondary">
                    <Pencil className="h-5 w-5" aria-hidden="true" />
                    {t('prescriptions.edit')}
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
