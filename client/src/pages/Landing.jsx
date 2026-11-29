import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Globe2,
  HeartPulse,
  ShieldCheck,
  Star,
  Stethoscope,
  Video,
  Wifi,
} from 'lucide-react';
import api from '../lib/api';
import useFetch from '../hooks/useFetch';

const steps = [
  { icon: Stethoscope, title: 'step1Title', text: 'step1Text' },
  { icon: CalendarCheck, title: 'step2Title', text: 'step2Text' },
  { icon: Video, title: 'step3Title', text: 'step3Text' },
];

const features = [
  { icon: Globe2, title: 'feature1Title', text: 'feature1Text' },
  { icon: Wifi, title: 'feature2Title', text: 'feature2Text' },
  { icon: ClipboardList, title: 'feature3Title', text: 'feature3Text' },
  { icon: ShieldCheck, title: 'feature4Title', text: 'feature4Text' },
];

const testimonials = [
  { key: 'testimonial1', name: 'testimonial1Name' },
  { key: 'testimonial2', name: 'testimonial2Name' },
  { key: 'testimonial3', name: 'testimonial3Name' },
];

export default function Landing() {
  const { t } = useTranslation();
  // Real counts from the platform — no invented marketing numbers.
  const liveStats = useFetch(() => api.get('/stats').then((r) => r.data.data), []);
  const stats = [
    { value: liveStats.data?.doctors ?? '—', key: 'statsDoctors' },
    { value: liveStats.data?.patients ?? '—', key: 'statsPatients' },
    { value: liveStats.data?.consultations ?? '—', key: 'statsConsults' },
    { value: liveStats.data?.villages ?? '—', key: 'statsVillages' },
  ];

  return (
    <>
      {/* Hero */}
      <section className="overflow-hidden bg-gradient-to-b from-brand-50 via-white to-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:py-20 lg:grid-cols-2">
          <div>
            <span className="badge bg-brand-100 text-brand-800">
              <HeartPulse className="h-4 w-4" aria-hidden="true" />
              {t('landing.badge')}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight text-slate-900 sm:text-5xl">
              {t('landing.heroTitle')}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">{t('landing.heroText')}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/register" className="btn-primary text-lg">
                {t('landing.cta')}
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link to="/symptom-checker" className="btn-secondary text-lg">
                {t('landing.secondaryCta')}
              </Link>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm font-bold text-brand-700">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              {t('landing.trusted')}
            </p>
          </div>

          {/* Decorative card — built with CSS/icons so it stays light on slow networks. */}
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -left-4 -top-4 h-24 w-24 rounded-full bg-brand-200/50" aria-hidden="true" />
            <div className="relative rounded-3xl border border-brand-100 bg-white p-6 shadow-card">
              <div className="flex items-center gap-4 rounded-2xl bg-brand-600 p-5 text-white">
                <Video className="h-10 w-10" aria-hidden="true" />
                <div>
                  <p className="text-lg font-extrabold">{t('common.appName')} Video</p>
                  <p className="text-sm text-brand-100">{t('common.tagline')}</p>
                </div>
              </div>
              <div className="mt-5 space-y-3">
                <div className="flex items-center gap-3 rounded-xl border-2 border-slate-100 p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                    <Stethoscope className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-800">Dr. Ananya Rao</p>
                    <p className="text-sm text-slate-500">General Physician</p>
                  </div>
                  <span className="badge bg-brand-50 text-brand-700">10:00 AM</span>
                </div>
                <div className="flex items-center gap-3 rounded-xl border-2 border-slate-100 p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                    <ClipboardList className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-bold text-slate-800">Digital prescription</p>
                    <p className="text-sm text-slate-500">Ready to download</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">{t('landing.howTitle')}</h2>
          <p className="mt-3 text-lg text-slate-600">{t('landing.howSubtitle')}</p>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, index) => (
            <div key={title} className="card text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
                <Icon className="h-8 w-8" aria-hidden="true" />
              </div>
              <p className="mt-4 text-sm font-extrabold text-brand-600">0{index + 1}</p>
              <h3 className="mt-1 text-xl font-extrabold text-slate-900">{t(`landing.${title}`)}</h3>
              <p className="mt-2 text-slate-600">{t(`landing.${text}`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-brand-50/60 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="text-center text-3xl font-extrabold text-slate-900 sm:text-4xl">{t('landing.featuresTitle')}</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card">
                <Icon className="h-8 w-8 text-brand-600" aria-hidden="true" />
                <h3 className="mt-4 text-lg font-extrabold text-slate-900">{t(`landing.${title}`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{t(`landing.${text}`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-brand-800 py-12 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="text-center text-2xl font-extrabold">{t('landing.statsTitle')}</h2>
          <div className="mt-8 grid grid-cols-2 gap-8 text-center lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.key}>
                <p className="text-3xl font-extrabold sm:text-4xl">{stat.value}</p>
                <p className="mt-1 text-sm text-brand-100">{t(`landing.${stat.key}`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="text-center text-3xl font-extrabold text-slate-900 sm:text-4xl">{t('landing.testimonialTitle')}</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {testimonials.map((item) => (
            <figure key={item.key} className="card">
              <div className="flex gap-1 text-amber-500" aria-label="5 stars">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star key={index} className="h-4 w-4 fill-current" aria-hidden="true" />
                ))}
              </div>
              <blockquote className="mt-4 leading-relaxed text-slate-700">“{t(`landing.${item.key}`)}”</blockquote>
              <figcaption className="mt-4 font-bold text-brand-700">{t(`landing.${item.name}`)}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16">
        <div className="rounded-3xl bg-gradient-to-r from-brand-700 to-brand-500 px-6 py-12 text-center text-white sm:px-12">
          <h2 className="text-3xl font-extrabold sm:text-4xl">{t('landing.finalCtaTitle')}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-lg text-brand-50">{t('landing.finalCtaText')}</p>
          <Link to="/register" className="btn mt-7 bg-white px-7 py-3 text-lg text-brand-800 hover:bg-brand-50">
            {t('landing.finalCtaButton')}
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
