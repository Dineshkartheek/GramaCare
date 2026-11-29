import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Copy, Download, ExternalLink, LockKeyhole, PhoneOff, ShieldCheck, Video } from 'lucide-react';
import api from '../lib/api';
import useFetch from '../hooks/useFetch';
import { downloadFromApi } from '../lib/download';
import { formatDate, formatTime } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useBandwidth } from '../context/BandwidthContext';
import { Alert, Spinner } from '../components/UI';

const JITSI_DOMAIN = import.meta.env.VITE_JITSI_DOMAIN || 'meet.jit.si';

/** Public Jitsi room. The random room id comes from the appointment record. */
function buildRoomUrl(roomName, displayName, cameraOff, lowBandwidth) {
  const base = `https://${JITSI_DOMAIN}/${encodeURIComponent(roomName)}`;
  const params = [`userinfo.displayName=${encodeURIComponent(`"${displayName}"`)}`];
  if (cameraOff) params.push('config.startWithVideoMuted=true');
  if (lowBandwidth) params.push('config.disableAudioLevels=true');
  return `${base}#${params.join('&')}`;
}

export default function VideoRoom() {
  const { t, i18n } = useTranslation();
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { lowBandwidth } = useBandwidth();
  const [cameraOff, setCameraOff] = useState(lowBandwidth); // start with camera off on slow connections
  const [copied, setCopied] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  const { data, loading, error } = useFetch(
    () => api.get(`/appointments/${appointmentId}/room`).then((r) => r.data.data),
    [appointmentId],
  );

  const roomUrl = data ? buildRoomUrl(data.roomName, user.name || 'GramaCare user', cameraOff, lowBandwidth) : '';

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(roomUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(t('video.roomLabel'), roomUrl);
    }
  };

  const grabReport = async (report) => {
    try {
      await downloadFromApi(`/reports/${report.id}/file`, report.originalName || 'report');
    } catch (err) {
      setDownloadError(err.message || t('reports.actionError'));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
            <Video className="h-8 w-8 text-brand-600" aria-hidden="true" />
            {t('video.title')}
          </h1>
          <p className="mt-2 text-lg text-slate-600">{t('video.subtitle')}</p>
        </div>
        <button type="button" onClick={() => navigate('/appointments')} className="btn-secondary border-red-300 text-red-700 hover:bg-red-50">
          <PhoneOff className="h-5 w-5" aria-hidden="true" />
          {t('video.leave')}
        </button>
      </div>

      {loading && <div className="mt-8 flex justify-center text-brand-700"><Spinner label={t('video.connecting')} /></div>}
      {error && (
        <div className="mt-8 max-w-2xl">
          <Alert title={error.code === 'NOT_CONFIRMED' ? t('video.notConfirmed') : t('common.somethingWrong')}>
            {error.message}
            <Link to="/appointments" className="mt-2 block font-extrabold underline">{t('appointments.title')}</Link>
          </Alert>
        </div>
      )}

      {data && (
        <>
          <div className="card mt-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-slate-500">{t('video.roomLabel')}</p>
              <p className="break-all font-mono text-sm font-bold text-slate-800">{data.roomName}</p>
              <p className="mt-1 text-sm text-slate-600">
                {data.appointment.doctor.name} · {formatDate(data.appointment.date, i18n.language)} · {formatTime(data.appointment.timeSlot)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={copyLink} className="btn-secondary">
                <Copy className="h-5 w-5" aria-hidden="true" />
                {copied ? t('video.copied') : t('video.copyLink')}
              </button>
              <a href={roomUrl} target="_blank" rel="noreferrer" className="btn-secondary">
                <ExternalLink className="h-5 w-5" aria-hidden="true" />
                {t('video.openInNewTab')}
              </a>
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
            <div>
              <label className="mb-2 flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm font-bold text-slate-700">
                <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={cameraOff} onChange={(e) => setCameraOff(e.target.checked)} />
                {t('video.lowBandwidthTip')}
              </label>
              <div className="overflow-hidden rounded-2xl border-2 border-slate-200 bg-slate-900 shadow-sm">
                <iframe
                  key={roomUrl}
                  src={roomUrl}
                  title={t('video.title')}
                  className="h-[65vh] min-h-[420px] w-full"
                  allow="camera; microphone; fullscreen; display-capture; autoplay"
                  allowFullScreen
                />
              </div>
              <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                <ShieldCheck className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                {t('video.privacy')} {t('video.permissionTip')}
              </p>
            </div>

            <aside className="space-y-5">
              <div className="card">
                <h2 className="text-lg font-extrabold text-slate-900">{t('video.participants')}</h2>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  <li className="rounded-lg bg-brand-50 p-2 font-bold text-brand-800">{data.appointment.doctor.name} · {t('common.roleDoctor')}</li>
                  <li className="rounded-lg bg-blue-50 p-2 font-bold text-blue-800">{data.appointment.patient.name} · {t('common.rolePatient')}</li>
                </ul>
                <p className="mt-3 flex items-center gap-2 text-xs font-bold text-slate-500">
                  <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                  {t('video.roomLabel')}
                </p>
              </div>

              <div className="card">
                <h2 className="text-lg font-extrabold text-slate-900">{t('video.reportsTitle')}</h2>
                {downloadError && <div className="mt-3"><Alert onClose={() => setDownloadError('')}>{downloadError}</Alert></div>}
                {data.reports.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-600">{t('video.noReports')}</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {data.reports.map((report) => (
                      <li key={report.id}>
                        <button type="button" onClick={() => grabReport(report)} className="flex w-full items-center gap-2 rounded-lg bg-slate-50 p-2 text-left text-sm font-bold text-brand-700 hover:bg-brand-50">
                          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="truncate">{report.originalName}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
