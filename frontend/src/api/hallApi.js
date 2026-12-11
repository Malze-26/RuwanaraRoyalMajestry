import axiosClient from './axiosClient';

export const hallApi = {
  // Public Hall & Service endpoints
  getHalls: (params = {}) => axiosClient.get('/halls', { params }),
  getHallById: (id, params = {}) => axiosClient.get(`/halls/${id}`, { params }),
  getHallServices: (params = {}) => axiosClient.get('/halls/services', { params }),
  checkAvailability: (id, params) => axiosClient.get(`/halls/${id}/availability`, { params }),
  getSlotCalendar: (id, params) => axiosClient.get(`/halls/${id}/slots`, { params }),

  // Customer Hall Reservation endpoints
  createReservation: (payload) => axiosClient.post('/hall-reservations', payload),
  getMyReservations: () => axiosClient.get('/hall-reservations/my'),
  requestChange: (id, payload) => axiosClient.patch(`/hall-reservations/${id}/change-request`, payload),
  cancelMyReservation: (id) => axiosClient.patch(`/hall-reservations/${id}/cancel`),

  // Staff & Admin Hall Management endpoints
  createHall: (payload) => axiosClient.post('/halls', payload),
  updateHall: (id, payload) => axiosClient.patch(`/halls/${id}`, payload),
  deleteHall: (id) => axiosClient.delete(`/halls/${id}`),

  createPackage: (hallId, payload) => axiosClient.post(`/halls/${hallId}/packages`, payload),
  updatePackage: (hallId, packageId, payload) =>
    axiosClient.patch(`/halls/${hallId}/packages/${packageId}`, payload),
  deletePackage: (hallId, packageId) =>
    axiosClient.delete(`/halls/${hallId}/packages/${packageId}`),

  createService: (payload) => axiosClient.post('/halls/services', payload),
  updateService: (serviceId, payload) => axiosClient.patch(`/halls/services/${serviceId}`, payload),
  deleteService: (serviceId) => axiosClient.delete(`/halls/services/${serviceId}`),

  // Staff & Admin Reservation Review endpoints
  getAllReservations: (params = {}) => axiosClient.get('/hall-reservations', { params }),
  updateQuotation: (id, payload) => axiosClient.patch(`/hall-reservations/${id}/quotation`, payload),
  confirmReservation: (id) => axiosClient.patch(`/hall-reservations/${id}/confirm`),
  rejectReservation: (id, rejectionReason) =>
    axiosClient.patch(`/hall-reservations/${id}/reject`, { rejectionReason }),
  completeReservation: (id) => axiosClient.patch(`/hall-reservations/${id}/complete`),
  recordDeposit: (id, payload) => axiosClient.post(`/hall-reservations/${id}/deposits`, payload),
};

export function formatLkr(value) {
  const num = Number(value || 0);
  return `Rs. ${num.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateOnly(isoValue) {
  if (!isoValue) return '-';
  return String(isoValue).slice(0, 10);
}

export function formatTimeOnly(isoValue) {
  if (!isoValue) return '-';
  const str = String(isoValue);
  const tIdx = str.indexOf('T');
  if (tIdx !== -1) {
    return str.slice(tIdx + 1, tIdx + 6);
  }
  return str.slice(0, 5);
}

export const HALL_STATUS_STYLES = {
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  CONFIRMED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-rose-100 text-rose-800 border-rose-200',
  CANCELLED: 'bg-stone-200 text-stone-700 border-stone-300',
  COMPLETED: 'bg-sky-100 text-sky-800 border-sky-200',
};

// `hall` says which banquet hall a photo was taken in ('king' / 'queen'); null = shared hotel photo.
// The photos show two different rooms. Assumed (confirm with the hotel): the carpeted crystal-chandelier
// ballroom is King's Court and the wood-floor hall with ring chandeliers is Queen's Court.
export const HALL_GALLERY_PHOTOS = [
  {
    url: '/images/hotel/ballroom-gold-chandeliers.jpg',
    hall: 'king',
    label: "King's Court — Crystal Chandeliers",
    caption: 'Pillared ballroom with crystal chandeliers, gold Chiavari chairs and white table linen',
  },
  {
    url: '/images/hotel/ballroom-red-chandeliers-dinner.jpg',
    hall: 'king',
    label: "King's Court — Crimson Dinner Setup",
    caption: 'Black and gold banquet tables under crimson cove lighting',
  },
  {
    url: '/images/hotel/ballroom-blue-chandeliers-dinner.jpg',
    hall: 'king',
    label: "King's Court — Royal Blue Evening",
    caption: 'Blue ceiling lighting, floral bridal dais and gold banquet seating',
  },
  {
    url: '/images/hotel/kandyan-dancers-ballroom.jpg',
    hall: 'king',
    label: "King's Court — Kandyan Dancers",
    caption: 'Traditional Kandyan dancers performing a wedding welcome in the ballroom',
  },
  {
    url: '/images/hotel/banquet-table-setting.jpg',
    hall: 'king',
    label: 'Black & Gold Banquet Table',
    caption: 'Round banquet table with gold ring centerpiece and red napkins',
  },
  {
    url: '/images/hotel/exterior-day-glass-facade.jpg',
    hall: null,
    label: 'Ruwanara Royal Majestry — Daytime Facade',
    caption: 'Glass-fronted entrance framed by tropical gardens',
  },
  {
    url: '/images/hotel/exterior-night-illuminated.jpg',
    hall: null,
    label: 'Illuminated Evening Entrance',
    caption: 'The entrance lit in red and gold for an evening celebration',
  },
  {
    url: '/images/hotel/ballroom-warm-gold.jpg',
    hall: 'king',
    label: "King's Court — Warm Gold Wedding Setup",
    caption: 'Crystal-chandelier grand ballroom arranged in warm gold and white wedding decor',
  },
  {
    url: '/images/hotel/kandyan-wes-dancers.jpg',
    hall: 'king',
    label: "King's Court Kandyan Welcome",
    caption: 'Traditional Wes dancers welcoming the couple inside the crystal-chandelier ballroom',
  },
  {
    url: '/assets/halls/ceremony-decor.jpg',
    hall: 'king',
    label: "King's Court Ceremony Stage",
    caption: 'Traditional wedding ceremony staging and floral decor inside the main ballroom',
  },
  {
    url: '/images/hotel/ballroom-red-lighting.jpg',
    hall: 'king',
    label: "King's Court — Crimson Gala Lighting",
    caption: 'Dramatic crimson ceiling cove lighting, golden pillars, and black & gold table settings',
  },
  {
    url: '/assets/halls/buffet-setup.jpg',
    hall: 'king',
    label: "King's Court Buffet Counter",
    caption: 'Curated Sri Lankan and international buffet dining presentation',
  },
  {
    url: '/assets/halls/queens-court.jpg',
    hall: 'queen',
    label: "Queen's Court Reception Layout",
    caption: 'Round banquet tables with gold-draped linens and floral hoop installations',
  },
  {
    url: '/assets/halls/kings-court.jpg',
    hall: 'queen',
    label: "Queen's Court Bridal Dais",
    caption: 'Bridal settee dais, LED ring chandeliers, and gold Chiavari banquet seating',
  },
  {
    url: '/images/hotel/ballroom-blue-lighting.jpg',
    hall: 'queen',
    label: "Queen's Court — Royal Blue Evening Setup",
    caption: 'Vibrant blue LED ceiling lighting, floral stage dais, and gold Chiavari banquet seating',
  },
  {
    url: '/images/hotel/banquet-table-decor.jpg',
    hall: 'queen',
    label: 'Formal Black & Gold Table Setting',
    caption: 'Round banquet tables with gold floral ring centerpieces, glassware, and red napkins',
  },
  {
    url: '/assets/halls/banquet-dining.jpg',
    hall: 'queen',
    label: "Queen's Court Fine Dining Table",
    caption: 'Formal glassware, floral ring centerpieces, and ambient hall lighting',
  },
  {
    url: '/images/hotel/exterior-facade-signage.jpg',
    hall: null,
    label: 'Ruwanara Royal Majestry Main Facade',
    caption: 'Signature glass facade and main entrance on Negombo Road, Dampelessa, Narammala',
  },
  {
    url: '/assets/halls/hotel-facade.jpg',
    hall: null,
    label: 'Ruwanara Royal Majestry Evening Exterior',
    caption: 'Illuminated colonnaded main entrance welcoming wedding and banquet guests',
  },
];

function hallPhotoKey(hall) {
  const name = String(hall?.name || '').toLowerCase();
  if (name.includes('king')) return 'king';
  if (name.includes('queen')) return 'queen';
  return null;
}

/**
 * Photos for one hall's detail page: photos the admin uploaded for this hall first,
 * then its library photos plus shared hotel photos (never another hall's).
 */
export function getHallGalleryPhotos(hall) {
  const uploaded = (Array.isArray(hall?.images) ? hall.images : []).map((url, i) => ({
    url,
    hall: 'uploaded',
    label: `${hall?.name || 'Hall'} — Photo ${i + 1}`,
    caption: '',
  }));
  const key = hallPhotoKey(hall);
  const library = key
    ? HALL_GALLERY_PHOTOS.filter((photo) => photo.hall === key || photo.hall === null)
    : HALL_GALLERY_PHOTOS;
  const seen = new Set(uploaded.map((photo) => photo.url));
  return [...uploaded, ...library.filter((photo) => !seen.has(photo.url))];
}

// grand-ballroom.jpg (seed default) is the same main-ballroom photograph as ceremony-decor.jpg.
const SAME_PHOTO_AS = {
  '/assets/halls/grand-ballroom.jpg': '/assets/halls/ceremony-decor.jpg',
};

export function isSamePhoto(urlA, urlB) {
  const a = SAME_PHOTO_AS[urlA] || urlA;
  const b = SAME_PHOTO_AS[urlB] || urlB;
  return a === b;
}

export function formatHallType(type) {
  return String(type || '').replace(/_/g, ' ');
}

export function getHallImageUrl(hall) {
  if (hall?.imageUrl) return hall.imageUrl;
  const name = String(hall?.name || '').toLowerCase();
  if (name.includes('king')) return '/assets/halls/ceremony-decor.jpg';
  if (name.includes('queen')) return '/assets/halls/queens-court.jpg';
  if (hall?.type === 'WEDDING') return '/assets/halls/grand-ballroom.jpg';
  return '/assets/halls/queens-court.jpg';
}

// Hall visits (Member 5): customers book a time to come and see a hall before reserving it.
export const hallVisitApi = {
  getSlots: (hallId, date) => axiosClient.get('/hall-visits/slots', { params: { hallId, date } }),
  createVisit: (payload) => axiosClient.post('/hall-visits', payload),
  getMyVisits: () => axiosClient.get('/hall-visits/my'),
  cancelMyVisit: (id) => axiosClient.patch(`/hall-visits/${id}/cancel`),
  getAllVisits: (params = {}) => axiosClient.get('/hall-visits', { params }),
  confirmVisit: (id, staffNote) => axiosClient.patch(`/hall-visits/${id}/confirm`, { staffNote }),
  rescheduleVisit: (id, payload) => axiosClient.patch(`/hall-visits/${id}/reschedule`, payload),
  cancelVisitByStaff: (id, staffNote) => axiosClient.patch(`/hall-visits/${id}/staff-cancel`, { staffNote }),
  recordOutcome: (id, outcome) => axiosClient.patch(`/hall-visits/${id}/outcome`, { outcome }),
  createReservationFromVisit: (visitId, payload) =>
    axiosClient.post(`/hall-reservations/from-visit/${visitId}`, payload),
};

// Same rule as the backend: packages are grouped by name, wedding events get wedding packages, etc.
function packageGroup(name) {
  if (/wedding|homecoming|poruwa/i.test(name || '')) return 'WEDDING';
  if (/corporate|conference|business|meeting|seminar/i.test(name || '')) return 'CORPORATE';
  return 'ANY';
}

function eventGroup(eventType) {
  if (/wedding|homecoming/i.test(eventType || '')) return 'WEDDING';
  if (/corporate|conference/i.test(eventType || '')) return 'CORPORATE';
  return 'ANY';
}

export function packageFitsEventType(packageName, eventType) {
  const pkg = packageGroup(packageName);
  const event = eventGroup(eventType);
  return pkg === 'ANY' || event === 'ANY' || pkg === event;
}

export const HALL_VISIT_STATUS_STYLES = {
  REQUESTED: 'bg-amber-100 text-amber-800 border-amber-200',
  CONFIRMED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  VISITED: 'bg-sky-100 text-sky-800 border-sky-200',
  CANCELLED: 'bg-stone-200 text-stone-700 border-stone-300',
  NO_SHOW: 'bg-rose-100 text-rose-800 border-rose-200',
};

/** Sri Lanka date (YYYY-MM-DD) `daysAhead` days from today. */
export function colomboDateIso(daysAhead = 0) {
  const d = new Date(Date.now() + 330 * 60 * 1000 + daysAhead * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}
