import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Globe, HeartPulse, LogOut, Menu, Stethoscope, Wifi, WifiOff, X } from 'lucide-react';
import { languages } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { useBandwidth } from '../context/BandwidthContext';
import useOnlineStatus from '../hooks/useOnlineStatus';
import EmergencyButton from './EmergencyButton';
import { Spinner } from './UI';

// Links appear once the relevant phase is built; placeholders render a
// friendly "coming soon" screen in the meantime.
const linksByRole = {
  patient: [
    { key: 'nav.findDoctors', to: '/doctors' },
    { key: 'nav.myAppointments', to: '/appointments' },
    { key: 'nav.reports', to: '/reports' },
    { key: 'nav.prescriptions', to: '/prescriptions' },
    { key: 'nav.symptomChecker', to: '/symptom-checker' },
  ],
  doctor: [
    { key: 'nav.myAppointments', to: '/appointments' },
    { key: 'nav.availability', to: '/doctor/availability' },
    { key: 'nav.prescriptions', to: '/prescriptions' },
  ],
  admin: [{ key: 'nav.admin', to: '/admin' }],
};

function NavItems({ links, onNavigate, mobile = false }) {
  const { t } = useTranslation();
  return links.map(({ key, to }) => (
    <NavLink
      key={to}
      to={to}
      onClick={onNavigate}
      className={({ isActive }) =>
        [
          mobile ? 'block rounded-lg px-4 py-3 text-base font-bold' : 'rounded-lg px-3 py-2 text-sm font-bold',
          isActive ? 'bg-brand-100 text-brand-800' : 'text-slate-700 hover:bg-brand-50 hover:text-brand-700',
        ].join(' ')
      }
    >
      {t(key)}
    </NavLink>
  ));
}

export default function Layout() {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const { lowBandwidth, setLowBandwidth } = useBandwidth();
  const online = useOnlineStatus();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const links = user ? linksByRole[user.role] || [] : [];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col pb-16">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-600 focus:px-4 focus:py-3 focus:font-bold focus:text-white"
      >
        {t('common.skipToContent')}
      </a>
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-brand-800" aria-label={t('common.home')}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Stethoscope className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="leading-tight">
              <span className="block text-lg font-extrabold">{t('common.appName')}</span>
              <span className="hidden text-[11px] text-slate-500 sm:block">{t('common.tagline')}</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {user && <NavItems links={links} />}
          </nav>

          <div className="flex items-center gap-2">
            <label htmlFor="language-select" className="sr-only">
              {t('common.language')}
            </label>
            <div className="relative">
              <Globe className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-700" aria-hidden="true" />
              <select
                id="language-select"
                value={i18n.language.split('-')[0]}
                onChange={(event) => i18n.changeLanguage(event.target.value)}
                className="min-h-[44px] rounded-xl border-2 border-slate-200 bg-white py-2 pl-8 pr-2 text-sm font-bold text-slate-700"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setLowBandwidth(!lowBandwidth)}
              aria-pressed={lowBandwidth}
              aria-label={t('common.lowBandwidth')}
              title={lowBandwidth ? t('common.lowBandwidthOn') : t('common.lowBandwidthOff')}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-2.5 text-xs font-bold ${lowBandwidth ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-brand-50'}`}
            >
              {lowBandwidth ? <WifiOff className="h-4 w-4" aria-hidden="true" /> : <Wifi className="h-4 w-4" aria-hidden="true" />}
              <span className="hidden xl:inline">{t('common.lowBandwidth')}</span>
            </button>

            {user ? (
              <>
                <span className="hidden max-w-[140px] truncate text-sm font-bold text-slate-700 xl:block">{user.name}</span>
                <button type="button" onClick={handleLogout} className="btn-secondary hidden px-3 py-2 text-sm sm:inline-flex">
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  {t('common.logout')}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="rounded-xl px-3 py-2 text-sm font-bold text-slate-700 hover:bg-brand-50">
                  {t('common.login')}
                </Link>
                <Link to="/register" className="btn-primary px-3 py-2 text-sm">
                  {t('common.register')}
                </Link>
              </>
            )}

            {user && (
              <button
                type="button"
                className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-label={menuOpen ? t('common.close') : t('common.openMenu')}
              >
                {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            )}
          </div>
        </div>

        {menuOpen && user && (
          <nav className="border-t border-slate-100 bg-white px-3 pb-3 lg:hidden" aria-label="Mobile navigation">
            <NavItems links={links} mobile onNavigate={() => setMenuOpen(false)} />
            <button type="button" onClick={handleLogout} className="mt-1 flex w-full items-center gap-2 rounded-lg px-4 py-3 text-left font-bold text-red-600 hover:bg-red-50 sm:hidden">
              <LogOut className="h-5 w-5" aria-hidden="true" />
              {t('common.logout')}
            </button>
          </nav>
        )}
      </header>

      {!online && (
        <div role="status" className="flex items-center justify-center gap-2 border-b-2 border-amber-200 bg-amber-100 px-4 py-2 text-sm font-extrabold text-amber-900">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          {t('common.offline')}
        </div>
      )}

      <main id="main-content" className="flex-1">
        <Suspense fallback={<div className="flex justify-center py-20"><Spinner label={t('common.loading')} /></div>}>
          <Outlet />
        </Suspense>
      </main>

      <footer className="border-t border-slate-100 bg-brand-900 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-2">
            <div className="flex items-center gap-2 font-extrabold">
              <HeartPulse className="h-6 w-6" aria-hidden="true" />
              {t('common.appName')}
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-brand-100">{t('footer.aboutText')}</p>
            <p className="mt-4 text-sm font-bold text-brand-200">{t('footer.contact')}</p>
          </div>
          <div>
            <h2 className="font-extrabold">{t('footer.quickLinks')}</h2>
            <ul className="mt-3 space-y-2 text-sm text-brand-100">
              <li><Link className="hover:text-white" to="/">{t('common.home')}</Link></li>
              <li><Link className="hover:text-white" to="/symptom-checker">{t('nav.symptomChecker')}</Link></li>
              <li><Link className="hover:text-white" to="/help">{t('common.help')}</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="font-extrabold">{t('common.register')}</h2>
            <p className="mt-3 text-sm text-brand-100">{t('footer.madeFor')}</p>
            <a href="tel:108" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-extrabold text-red-700">
              108 — {t('common.ambulance')}
            </a>
          </div>
        </div>
      </footer>

      <EmergencyButton />
    </div>
  );
}
