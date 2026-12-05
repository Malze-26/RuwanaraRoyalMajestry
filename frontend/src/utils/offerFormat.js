export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB') : '-');
export const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
export const discountLabel = (o) =>
  o.discountType === 'PERCENTAGE' ? `${Number(o.discountValue)}% OFF` : `LKR ${Number(o.discountValue).toLocaleString('en-LK')} OFF`;

export function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(date).toLocaleDateString('en-GB');
}

/** Whole days left until the offer ends (0 = last day). */
export const daysLeft = (validTo) => Math.max(0, Math.ceil((new Date(validTo).getTime() - Date.now()) / 86400000));

export const TARGET = {
  ALL: { label: 'All services', cta: 'Explore the hotel', to: '/rooms' },
  ROOMS: { label: 'Rooms & Stays', cta: 'Book a room', to: '/rooms' },
  HALLS: { label: 'Halls & Events', cta: 'Reserve a hall', to: '/halls' },
  DINING: { label: 'Dining', cta: 'View dining', to: '/dining' },
};
