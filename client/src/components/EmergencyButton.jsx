import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Ambulance, MapPin, PhoneCall, X } from 'lucide-react';

/** Always-visible emergency access — required on every page. */
export default function EmergencyButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-40 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-red-600 px-5 py-3 text-base font-extrabold text-white shadow-lg shadow-red-900/20 hover:bg-red-700"
        aria-label={`${t('common.emergency')}: ${t('common.ambulance')}`}
      >
        <Ambulance className="h-5 w-5" aria-hidden="true" />
        108
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="emergency-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2 id="emergency-title" className="flex items-center gap-2 text-2xl font-extrabold text-red-700">
                <Ambulance className="h-6 w-6" aria-hidden="true" />
                {t('emergency.title')}
              </h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-slate-100" aria-label={t('common.close')}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 text-slate-700">{t('emergency.text')}</p>
            <a href="tel:108" className="btn-danger mt-5 w-full text-lg">
              <PhoneCall className="h-5 w-5" aria-hidden="true" />
              {t('common.callAmbulance')}
            </a>

            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <h3 className="flex items-center gap-2 font-bold text-slate-800">
                <MapPin className="h-5 w-5 text-brand-600" aria-hidden="true" />
                {t('emergency.nearbyTitle')}
              </h3>
              <p className="mt-1 text-sm text-slate-600">{t('emergency.nearbyText')}</p>
            </div>
            <p className="mt-4 text-xs text-slate-500">{t('emergency.disclaimer')}</p>
          </div>
        </div>
      )}
    </>
  );
}
