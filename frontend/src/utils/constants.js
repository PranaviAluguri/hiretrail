export const STATUSES = [
  { key: 'applied', label: 'Applied', color: '#3b82f6' },
  { key: 'interviewing', label: 'Interviewing', color: '#f59e0b' },
  { key: 'offer', label: 'Offer', color: '#10b981' },
  { key: 'rejected', label: 'Rejected', color: '#ef4444' },
];
export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
