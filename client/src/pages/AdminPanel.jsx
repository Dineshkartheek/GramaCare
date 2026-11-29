import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  FileText,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  UserX,
  Users,
  XCircle,
} from 'lucide-react';
import api from '../lib/api';
import useFetch from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import { Alert, EmptyState, Spinner } from '../components/UI';
import { formatTimestamp } from '../lib/format';

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <div className="card flex items-center gap-4">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <div>
        <p className="text-2xl font-extrabold text-slate-900">{value ?? '—'}</p>
        <p className="text-sm font-bold text-slate-600">{label}</p>
      </div>
    </div>
  );
}

export default function AdminPanel() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [tab, setTab] = useState('pending');
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState(null);

  const stats = useFetch(() => api.get('/admin/stats').then((r) => r.data.data), []);
  const doctors = useFetch(() => api.get('/admin/doctors?status=all').then((r) => r.data.data.doctors), []);
  const users = useFetch(() => api.get('/admin/users').then((r) => r.data.data.users), []);

  const reloadAll = () => {
    stats.reload();
    doctors.reload();
    users.reload();
  };

  const act = async (url, payload) => {
    setBusyId(payload.id);
    setMessage(null);
    try {
      const response = await api.patch(url, payload.body);
      setMessage({ type: 'success', text: response.data.message });
      reloadAll();
    } catch (error) {
      setMessage({ type: 'error', text: error.message || t('admin.error') });
    } finally {
      setBusyId(null);
    }
  };

  const confirmThen = (text, callback) => {
    if (window.confirm(text)) callback();
  };

  const pending = (doctors.data || []).filter((doctor) => !doctor.approved);
  const approved = (doctors.data || []).filter((doctor) => doctor.approved);
  const tabs = [
    { key: 'pending', label: `${t('admin.tabPending')} (${pending.length})` },
    { key: 'doctors', label: `${t('admin.tabDoctors')} (${approved.length})` },
    { key: 'users', label: `${t('admin.tabUsers')} (${users.data?.length || 0})` },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">{t('admin.title')}</h1>
            <p className="mt-1 text-slate-600">{t('admin.subtitle')}</p>
          </div>
        </div>
        <button type="button" onClick={reloadAll} className="btn-secondary">
          <RefreshCw className="h-5 w-5" aria-hidden="true" />
          {t('admin.reload')}
        </button>
      </div>

      {message && (
        <div className="mt-6">
          <Alert type={message.type}>{message.text}</Alert>
        </div>
      )}

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label={t('admin.statUsers')} value={stats.data?.users.total} tone="bg-brand-100 text-brand-700" />
        <StatCard icon={UserCheck} label={t('admin.statApprovedDoctors')} value={stats.data?.doctors.approved} tone="bg-blue-100 text-blue-700" />
        <StatCard icon={ClipboardList} label={t('admin.statPendingDoctors')} value={stats.data?.doctors.pending} tone="bg-amber-100 text-amber-700" />
        <StatCard icon={Activity} label={t('admin.statAppointments')} value={stats.data?.appointments.total} tone="bg-purple-100 text-purple-700" />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <StatCard icon={FileText} label={t('admin.statReports')} value={stats.data?.reports} tone="bg-slate-100 text-slate-700" />
        <StatCard icon={Stethoscope} label={t('admin.statPrescriptions')} value={stats.data?.prescriptions} tone="bg-slate-100 text-slate-700" />
        <StatCard icon={UserX} label={t('admin.statInactive')} value={stats.data?.users.inactive} tone="bg-slate-100 text-slate-700" />
      </div>

      <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label={t('admin.title')}>
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`min-h-[48px] rounded-xl px-4 py-2 font-bold ${tab === key ? 'bg-brand-600 text-white' : 'border-2 border-slate-200 bg-white text-slate-700 hover:bg-brand-50'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-4">
        {tab === 'pending' && (
          pending.length ? pending.map((doctor) => (
            <div key={doctor.doctorId} className="card flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900">{doctor.name}</h2>
                  <span className="badge bg-amber-100 text-amber-800">{t('admin.pending')}</span>
                </div>
                <p className="mt-1 font-bold text-brand-700">{doctor.specialization} · {t('admin.experience')}: {doctor.experienceYears} {t('admin.years')}</p>
                <p className="mt-2 text-sm text-slate-600">
                  {doctor.village}{doctor.district ? `, ${doctor.district}` : ''} · {doctor.phone} · {doctor.email || '—'}
                </p>
                <p className="mt-1 text-sm text-slate-600">{t('admin.languages')}: {doctor.languages}</p>
                {doctor.bio && <p className="mt-2 text-sm text-slate-600">{doctor.bio}</p>}
                <p className="mt-2 text-xs font-bold text-slate-500">
                  {t('admin.requested')}: {formatTimestamp(doctor.requestedAt, i18n.language)}
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-2 sm:w-44">
                <button
                  type="button"
                  className="btn-primary w-full"
                  disabled={busyId === doctor.doctorId}
                  onClick={() => confirmThen(`${t('admin.approveConfirm')} ${doctor.name}?`, () => act(`/admin/doctors/${doctor.doctorId}/approval`, { id: doctor.doctorId, body: { approved: true } }))}
                >
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  {busyId === doctor.doctorId ? t('common.submitting') : t('admin.approve')}
                </button>
                <button
                  type="button"
                  className="btn-secondary w-full"
                  disabled={busyId === doctor.doctorId}
                  onClick={() => confirmThen(`${t('admin.rejectConfirm')} ${doctor.name}?`, () => act(`/admin/doctors/${doctor.doctorId}/approval`, { id: doctor.doctorId, body: { approved: false } }))}
                >
                  <XCircle className="h-5 w-5" aria-hidden="true" />
                  {t('admin.reject')}
                </button>
              </div>
            </div>
          )) : (
            <EmptyState icon={CheckCircle2} title={t('admin.noPending')} text={t('admin.noPendingText')} />
          )
        )}

        {tab === 'doctors' && (
          <div className="grid gap-4 md:grid-cols-2">
            {approved.map((doctor) => (
              <div key={doctor.doctorId} className="card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">{doctor.name}</h2>
                    <p className="mt-1 text-sm font-bold text-brand-700">{doctor.specialization}</p>
                  </div>
                  <span className="badge bg-brand-100 text-brand-800">{t('admin.approved')}</span>
                </div>
                <p className="mt-3 text-sm text-slate-600">
                  {doctor.village}{doctor.district ? `, ${doctor.district}` : ''} · {t('admin.experience')}: {doctor.experienceYears} {t('admin.years')}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {t('admin.appointments')}: {doctor.appointmentCount} · {t('admin.slots')}: {doctor.availabilityCount}
                </p>
                <button
                  type="button"
                  className="btn-secondary mt-4 w-full"
                  disabled={busyId === doctor.doctorId}
                  onClick={() => confirmThen(`${t('admin.revokeConfirm')} ${doctor.name}?`, () => act(`/admin/doctors/${doctor.doctorId}/approval`, { id: doctor.doctorId, body: { approved: false } }))}
                >
                  <UserX className="h-5 w-5" aria-hidden="true" />
                  {t('admin.revoke')}
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'users' && (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b-2 border-slate-100 text-slate-600">
                <tr>
                  <th className="py-3">{t('admin.name')}</th>
                  <th>{t('admin.role')}</th>
                  <th>{t('admin.phone')}</th>
                  <th>{t('admin.village')}</th>
                  <th>{t('admin.status')}</th>
                  <th>{t('admin.action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(users.data || []).map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 font-bold text-slate-800">{item.name}</td>
                    <td>{t(`common.role${item.role.charAt(0).toUpperCase() + item.role.slice(1)}`)}</td>
                    <td>{item.phone}</td>
                    <td>{item.village || '—'}</td>
                    <td>
                      <span className={`badge ${item.active ? 'bg-brand-100 text-brand-800' : 'bg-red-100 text-red-800'}`}>
                        {item.active ? t('admin.active') : t('admin.inactive')}
                      </span>
                    </td>
                    <td>
                      {item.id === user.id ? (
                        <span className="text-xs font-bold text-slate-500">{t('admin.yourAccount')}</span>
                      ) : (
                        <button
                          type="button"
                          className="font-bold text-brand-700 underline"
                          disabled={busyId === item.id}
                          onClick={() => {
                            const verb = item.active ? t('admin.deactivateConfirm') : t('admin.activateConfirm');
                            confirmThen(`${verb} ${item.name}?`, () => act(`/admin/users/${item.id}/active`, { id: item.id, body: { active: !item.active } }));
                          }}
                        >
                          {busyId === item.id ? t('common.submitting') : item.active ? t('admin.deactivate') : t('admin.activate')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {['stats', 'doctors', 'users'].some((key) => ({ stats, doctors, users })[key].loading) && (
          <div className="flex justify-center py-6"><Spinner label={t('common.loading')} /></div>
        )}
        {(stats.error || doctors.error || users.error) && (
          <Alert type="error">{t('admin.error')}</Alert>
        )}
      </div>
    </div>
  );
}
