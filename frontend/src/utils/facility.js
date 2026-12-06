export const DAY_NAMES = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
];

export const CATEGORY_LABELS = {
    POOL: 'Swimming Pool',
    SPA: 'Spa',
    GYM: 'Gym',
    PARKING: 'Parking',
    RECREATION: 'Recreation',
    OTHER: 'Facility',
};

export function getPrimaryImage(facility) {
    const images = facility.images || [];
    const primary = images.find((img) => img.isPrimary) || images[0];
    return primary?.imageUrl || facility.imageUrl || null;
}

export function formatHours(entry) {
    if (!entry) return null;
    if (entry.isClosed) return 'Closed';
    if (!entry.openTime && !entry.closeTime) return null;
    return `${entry.openTime || '--'} - ${entry.closeTime || '--'}`;
}

/** Text for "open today" on cards. Falls back to the free-text openingHours column. */
export function getTodayHours(facility) {
    const today = (facility.hours || []).find((h) => h.dayOfWeek === new Date().getDay());
    const formatted = formatHours(today);
    if (formatted) return today.isClosed ? 'Closed today' : `Today: ${formatted}`;
    return facility.openingHours || null;
}