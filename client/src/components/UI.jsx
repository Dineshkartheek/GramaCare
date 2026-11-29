import { AlertCircle, CheckCircle2, Inbox } from 'lucide-react';

/** Accessible loading indicator used on buttons and pages. */
export function Spinner({ label = 'Loading...', className = '' }) {
  return (
    <span role="status" className={`inline-flex items-center gap-2 ${className}`}>
      <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
        <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="opacity-90" />
      </svg>
      <span>{label}</span>
    </span>
  );
}

/** Friendly inline error/success message. */
export function Alert({ type = 'error', title, children, onClose }) {
  const styles =
    type === 'success'
      ? 'border-brand-200 bg-brand-50 text-brand-900'
      : type === 'info'
        ? 'border-blue-200 bg-blue-50 text-blue-900'
        : 'border-red-200 bg-red-50 text-red-800';
  const Icon = type === 'success' ? CheckCircle2 : AlertCircle;

  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-xl border-2 p-4 ${styles}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="flex-1">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className="text-sm leading-relaxed">{children}</div>}
      </div>
      {onClose && (
        <button type="button" onClick={onClose} className="rounded-lg px-2 font-bold" aria-label="Dismiss message">
          ×
        </button>
      )}
    </div>
  );
}

/** Form field with a visible label, hint and per-field validation message. */
export function Field({ id, label, error, hint, children, className = '' }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
      {error && (
        <p className="mt-1 text-sm font-bold text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Consistent empty state (used across list pages). */
export function EmptyState({ title, text, action, icon: Icon = Inbox }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center">
      <Icon className="mb-3 h-12 w-12 text-brand-500" aria-hidden="true" />
      <h3 className="text-xl font-extrabold text-slate-800">{title}</h3>
      {text && <p className="mt-2 max-w-md text-slate-600">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
