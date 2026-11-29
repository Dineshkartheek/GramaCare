const LOCALE_MAP = { en: 'en-IN', hi: 'hi-IN', te: 'te-IN' };

/** YYYY-MM-DD in the device's local timezone (avoids UTC day shifts). */
export function localDateString(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function formatDate(dateString, language = 'en') {
  if (!dateString) return '';
  return new Date(`${dateString}T00:00:00`).toLocaleDateString(LOCALE_MAP[language] || 'en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** SQLite datetime('now') values are UTC without a timezone suffix. */
export function formatTimestamp(value, language = 'en') {
  if (!value) return '';
  const date = new Date(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(LOCALE_MAP[language] || 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** "14:30" -> "2:30 PM" — easier for patients to read aloud. */
export function formatTime(time) {
  if (!time) return '';
  const [hours, minutes] = time.split(':').map(Number);
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

export function initials(name = '') {
  return name
    .replace(/^Dr\.?\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

/** Human-readable file size, e.g. 1.2 MB. */
export function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
