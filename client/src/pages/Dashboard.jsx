import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CalendarDays,
  ClipboardList,
  Clock3,
  FileText,
  LayoutDashboard,
  Search,
  ShieldCheck,
  Stethoscope,
  UploadCloud,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Alert } from '../components/UI';
import AppointmentSummary from '../components/AppointmentSummary';

const cardsByRole = {
  patient: [
    { to: '/appointments', key: 'myAppointments', text: 'myAppointmentsText', icon: CalendarDays, color: 'bg-brand-100 text-brand-700' },
    { to: '/doctors', key: 'findDoctors', text: 'findDoctorsText', icon: Search, color: 'bg-blue-100 text-blue-700' },
    { to: '/reports', key: 'reports', text: 'reportsText', icon: UploadCloud, color: 'bg-amber-100 text-amber-700' },
    { to: '/prescriptions', key: 'prescriptions', text: 'prescriptionsText', icon: FileText, color: 'bg-purple-100 text-purple-700' },
    { to: '/symptom-checker', key: 'symptomChecker', text: 'symptomCheckerText', icon: ClipboardList, color: 'bg-rose-100 text-rose-700' },
  ],
  doctor: [
    { to: '/appointments', key: 'todayAppointments', text: 'myAppointmentsText', icon: CalendarDays, color: 'bg-brand-100 text-brand-700' },
    { to: '/doctor/availability', key: 'availability', text: 'availabilityText', icon: Clock3, color: 'bg-blue-100 text-blue-700' },
    { to: '/prescriptions', key: 'prescriptions', text: 'prescriptionsText', icon: FileText, color: 'bg-purple-100 text-purple-700' },
    { to: '/reports', key: 'reports', text: 'reportsText', icon: UploadCloud, color: 'bg-amber-100 text-amber-700' },
  ],
  admin: [
    { to: '/admin', key: 'adminPanel', text: 'adminPanelText', icon: ShieldCheck, color: 'bg-brand-100 text-brand-700' },
  ],
};

export default function Dashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const cards = cardsByRole[user.role] || [];
  const isPendingDoctor = user.role === 'doctor' && user.doctor && !user.doctor.approved;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="card flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-brand-600">{t(`common.role${user.role.charAt(0).toUpperCase() + user.role.slice(1)}`)}</p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
            {t('dashboard.greeting')}, {user.name.split(' ')[0]}!
          </h1>
          <p className="mt-2 text-slate-600">{t('dashboard.subtitle')}</p>
          <p className="mt-3 text-sm text-slate-500">
            {user.village}{user.district ? `, ${user.district}` : ''} · {t('dashboard.memberSince')}{' '}
            {new Date(user.createdAt).toLocaleDateString()}
          </p>
        </div>
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
          {user.role === 'doctor' ? <Stethoscope className="h-10 w-10" /> : user.role === 'admin' ? <ShieldCheck className="h-10 w-10" /> : <LayoutDashboard className="h-10 w-10" />}
        </div>
      </div>

      {isPendingDoctor && (
        <div className="mt-6">
          <Alert type="info" title={t('auth.doctorPending')}>
            {t('auth.doctorPendingText')}
          </Alert>
        </div>
      )}

      <AppointmentSummary />

      <h2 className="mt-10 text-xl font-extrabold text-slate-900">{t('dashboard.quickActions')}</h2>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(({ to, key, text, icon: Icon, color }) => (
          <Link key={to} to={to} className="card group flex items-start gap-4 transition hover:-translate-y-0.5 hover:border-brand-200">
            <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${color}`}>
              <Icon className="h-7 w-7" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-lg font-extrabold text-slate-900 group-hover:text-brand-700">{t(`dashboard.${key}`)}</span>
              <span className="mt-1 block text-sm text-slate-600">{t(`dashboard.${text}`)}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
