import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, LogIn, ShieldCheck, Stethoscope, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Alert, Field, Spinner } from '../components/UI';

const demoAccounts = [
  { role: 'admin', phone: '9000000000', icon: ShieldCheck },
  { role: 'doctor', phone: '9000000001', icon: Stethoscope },
  { role: 'patient', phone: '9000000101', icon: User },
];

export default function Login() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(identifier.trim(), password);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || t('common.somethingWrong'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-gradient-to-b from-brand-50 to-white">
      <div className="mx-auto flex max-w-md flex-col px-4 py-12">
        <div className="card">
          <h1 className="text-3xl font-extrabold text-slate-900">{t('auth.welcomeBack')}</h1>
          <p className="mt-2 text-slate-600">{t('auth.loginSubtitle')}</p>

          {error && (
            <div className="mt-5">
              <Alert title={t('auth.loginFailed')}>{error}</Alert>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <Field id="identifier" label={t('auth.identifierLabel')}>
              <input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                inputMode="text"
                className="input"
                placeholder={t('auth.identifierPlaceholder')}
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                required
              />
            </Field>

            <Field id="password" label={t('auth.passwordLabel')}>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="input pr-12"
                  placeholder={t('auth.passwordPlaceholder')}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </Field>

            <button type="submit" className="btn-primary w-full text-lg" disabled={busy}>
              {busy ? <Spinner label={t('common.submitting')} /> : <><LogIn className="h-5 w-5" aria-hidden="true" />{t('auth.loginButton')}</>}
            </button>
          </form>

          <p className="mt-6 text-center text-slate-600">
            {t('auth.noAccount')}{' '}
            <Link to="/register" className="font-extrabold text-brand-700 underline">
              {t('auth.createAccount')}
            </Link>
          </p>
        </div>

        <div className="mt-5 rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/60 p-4">
          <p className="font-extrabold text-brand-800">{t('auth.demoAccounts')}</p>
          <p className="mt-1 text-sm text-slate-600">{t('auth.demoHint')}</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {demoAccounts.map(({ role, phone, icon: Icon }) => (
              <button
                key={role}
                type="button"
                onClick={() => {
                  setIdentifier(phone);
                  setPassword('Demo@123');
                  setError('');
                }}
                className="flex flex-col items-center gap-1 rounded-xl bg-white px-2 py-3 text-sm font-bold text-brand-800 shadow-sm hover:bg-brand-100"
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                {t(`common.role${role.charAt(0).toUpperCase() + role.slice(1)}`)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
