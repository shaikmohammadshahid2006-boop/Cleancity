export const COMPLAINT_CATEGORIES = [
  'Overflowing garbage bins',
  'Illegal garbage dumping',
  'Wet waste problems',
  'Dry waste problems',
  'Plastic waste',
  'Public toilet cleanliness',
  'Drainage problems',
  'Street cleanliness',
  'Other sanitation problems',
];

export const COMPLAINT_STATUSES = [
  'Submitted',
  'Pending Assignment',
  'Assigned',
  'In Progress',
  'Completed',
  'Verified',
];

export const STATUS_STYLES = {
  Submitted: 'bg-slate-100 text-slate-700 border-slate-200',
  'Pending Assignment': 'bg-amber-50 text-amber-800 border-amber-200',
  Assigned: 'bg-sky-50 text-sky-800 border-sky-200',
  'In Progress': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Verified: 'bg-green-100 text-green-900 border-green-300',
};

const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5000')
  .replace(/\/api\/?$/, '')
  .replace(/\/+$/, '');

export function resolveMediaUrl(pathOrUrl) {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  return `${API_ORIGIN}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

export function formatDateTime(dateValue) {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getGoogleMapsDirectionsUrl(latitude, longitude) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${latitude},${longitude}`
  )}`;
}
