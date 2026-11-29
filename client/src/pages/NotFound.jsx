import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Compass } from 'lucide-react';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
      <span className="flex h-24 w-24 items-center justify-center rounded-full bg-brand-100 text-brand-700">
        <Compass className="h-12 w-12" aria-hidden="true" />
      </span>
      <p className="mt-6 text-6xl font-extrabold text-brand-600">404</p>
      <h1 className="mt-3 text-2xl font-extrabold text-slate-900">{t('notFound.title')}</h1>
      <p className="mt-3 text-slate-600">{t('notFound.text')}</p>
      <Link to="/" className="btn-primary mt-7">{t('notFound.goHome')}</Link>
    </div>
  );
}
