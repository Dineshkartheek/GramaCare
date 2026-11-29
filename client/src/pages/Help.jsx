import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Ambulance,
  BookOpen,
  FileText,
  Globe2,
  HeartPulse,
  Phone,
  Search,
  Video,
  Wifi,
} from 'lucide-react';
import { Alert } from '../components/UI';

const guides = [
  { icon: Search, title: 'guide1Title', text: 'guide1Text', to: '/doctors', cta: 'guide1Cta' },
  { icon: Video, title: 'guide2Title', text: 'guide2Text', to: '/appointments', cta: 'guide2Cta' },
  { icon: FileText, title: 'guide3Title', text: 'guide3Text', to: '/reports', cta: 'guide3Cta' },
];

const faqs = ['faq1', 'faq2', 'faq3', 'faq4', 'faq5'];

export default function Help() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
          <BookOpen className="h-7 w-7" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">{t('help.title')}</h1>
          <p className="mt-1 text-lg text-slate-600">{t('help.subtitle')}</p>
        </div>
      </div>

      <div className="mt-6">
        <Alert type="info" title={t('help.emergencyTitle')}>{t('help.emergencyText')}</Alert>
      </div>

      <section className="card mt-8">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
          <HeartPulse className="h-6 w-6 text-brand-600" aria-hidden="true" />
          {t('help.aboutTitle')}
        </h2>
        <p className="mt-3 leading-relaxed text-slate-700">{t('help.aboutText')}</p>
        <p className="mt-3 leading-relaxed text-slate-700">{t('help.aboutText2')}</p>
      </section>

      <h2 className="mt-10 text-xl font-extrabold text-slate-900">{t('help.guideTitle')}</h2>
      <div className="mt-5 grid gap-5 md:grid-cols-3">
        {guides.map(({ icon: Icon, title, text, to, cta }) => (
          <div key={title} className="card flex flex-col">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="mt-3 text-lg font-extrabold text-slate-900">{t(`help.${title}`)}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{t(`help.${text}`)}</p>
            <Link to={to} className="mt-4 font-bold text-brand-700 underline">{t(`help.${cta}`)} →</Link>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <div className="card">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <Globe2 className="h-5 w-5 text-brand-600" aria-hidden="true" />
            {t('help.languageTitle')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{t('help.languageText')}</p>
        </div>
        <div className="card">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <Wifi className="h-5 w-5 text-brand-600" aria-hidden="true" />
            {t('help.lowDataTitle')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{t('help.lowDataText')}</p>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-extrabold text-slate-900">{t('help.faqTitle')}</h2>
        <div className="mt-4 space-y-3">
          {faqs.map((key) => (
            <details key={key} className="card group">
              <summary className="cursor-pointer text-lg font-bold text-slate-800 marker:text-brand-600">
                {t(`help.${key}Q`)}
              </summary>
              <p className="mt-3 leading-relaxed text-slate-600">{t(`help.${key}A`)}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="card mt-10 flex flex-col gap-4 bg-brand-900 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold">
            <Ambulance className="h-6 w-6" aria-hidden="true" />
            {t('help.contactTitle')}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-brand-100">{t('help.contactText')}</p>
        </div>
        <a href="tel:108" className="btn-danger w-full shrink-0 sm:w-auto">
          <Phone className="h-5 w-5" aria-hidden="true" />
          {t('common.callAmbulance')}
        </a>
      </section>
    </div>
  );
}
