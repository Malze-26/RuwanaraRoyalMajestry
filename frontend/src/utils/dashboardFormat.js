export function formatCurrencyLkr(value) {
  const num = Number(value || 0);
  return `Rs. ${num.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateShort(isoValue) {
  if (!isoValue) return '-';
  return String(isoValue).slice(0, 10);
}

export function formatTimeShort(isoValue) {
  if (!isoValue) return '-';
  const str = String(isoValue);
  const tIdx = str.indexOf('T');
  if (tIdx !== -1) {
    return str.slice(tIdx + 1, tIdx + 6);
  }
  return str.slice(0, 5);
}

export const STATUS_BADGE_MAP = {
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  CONFIRMED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  CHECKED_IN: 'bg-sky-100 text-sky-800 border-sky-200',
  CHECKED_OUT: 'bg-stone-200 text-stone-700 border-stone-300',
  COMPLETED: 'bg-sky-100 text-sky-800 border-sky-200',
  REJECTED: 'bg-rose-100 text-rose-800 border-rose-200',
  CANCELLED: 'bg-stone-200 text-stone-700 border-stone-300',
  AVAILABLE: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  OCCUPIED: 'bg-sky-100 text-sky-800 border-sky-200',
  MAINTENANCE: 'bg-amber-100 text-amber-800 border-amber-200',
  INACTIVE: 'bg-stone-200 text-stone-700 border-stone-300',
};

export const PERMISSION_LABELS = {
  all: 'Full Administrator Access',
  manageRooms: 'Manage Rooms & Images',
  manageBookings: 'Manage Room Bookings',
  manageHalls: 'Manage Halls & Packages',
  manageReservations: 'Manage Hall Reservations',
  manageMenus: 'Manage Restaurant & Menus',
  manageFacilities: 'Manage Pool & Facilities',
  manageOffers: 'Manage Offers & Marketing',
  manageEnquiries: 'Manage Enquiries & Feedback',
  recordPayments: 'Record Payments & Deposits',
  viewReports: 'View Business Reports',
  manageStaff: 'Manage Staff & Roles',
};
