const prisma = require('../config/db');
const { AppError } = require('../utils/apiResponse');

const GALLERY_CATEGORIES = Object.freeze([
    'HOTEL',
    'ROOMS',
    'BANQUET_HALLS',
    'RESTAURANT',
    'POOLS',
    'FACILITIES',
    'EVENTS',
]);

const ORDER_BY_DISPLAY = [{ displayOrder: 'asc' }, { id: 'asc' }];

const hotelInfoSelect = {
    name: true,
    tagline: true,
    address: true,
    city: true,
    country: true,
    phone1: true,
    phone2: true,
    email: true,
    mapEmbedUrl: true,
    checkInTime: true,
    checkOutTime: true,
    logoUrl: true,
    updatedAt: true,
};

const facilitySelect = {
    id: true,
    name: true,
    category: true,
    description: true,
    openingHours: true,
    location: true,
    imageUrl: true,
    iconUrl: true,
    displayOrder: true,
    images: {
        select: { id: true, imageUrl: true, altText: true, isPrimary: true, displayOrder: true },
        orderBy: ORDER_BY_DISPLAY,
    },
    hours: {
        select: { dayOfWeek: true, openTime: true, closeTime: true, isClosed: true },
        orderBy: { dayOfWeek: 'asc' },
    },
};

// ---------------------------------------------------------------------------
// Hotel info & About
// ---------------------------------------------------------------------------
function findHotelInfo() {
    return prisma.hotelInfo.findUnique({ where: { id: 1 }, select: hotelInfoSelect });
}

async function getHotelInfo() {
    const info = await findHotelInfo();
    if (!info) {
        throw new AppError('Hotel information has not been set up yet.', 404);
    }
    return info;
}

async function getAbout() {
    const about = await prisma.aboutContent.findUnique({
        where: { id: 1 },
        select: {
            title: true,
            overview: true,
            history: true,
            vision: true,
            mission: true,
            imageUrl: true,
            updatedAt: true,
        },
    });
    if (!about) {
        throw new AppError('About content has not been set up yet.', 404);
    }
    return about;
}

// ---------------------------------------------------------------------------
// Home page building blocks
// ---------------------------------------------------------------------------
function getHeroSlides() {
    return prisma.heroSlides.findMany({
        where: { isActive: true },
        select: {
            id: true,
            title: true,
            subtitle: true,
            imageUrl: true,
            buttonText: true,
            buttonLink: true,
            displayOrder: true,
        },
        orderBy: ORDER_BY_DISPLAY,
    });
}

function getHighlights() {
    return prisma.homeHighlights.findMany({
        where: { isActive: true },
        select: {
            id: true,
            title: true,
            description: true,
            icon: true,
            imageUrl: true,
            linkUrl: true,
            displayOrder: true,
        },
        orderBy: ORDER_BY_DISPLAY,
    });
}

async function getFeaturedTestimonials(limit = 6) {
    const feedbacks = await prisma.feedback.findMany({
        where: { isPublished: true, isFeatured: true },
        select: {
            id: true,
            rating: true,
            comment: true,
            createdAt: true,
            customer: { select: { firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
    });

    // Public output: first name + last initial only. No email, phone or ids.
    return feedbacks.map((f) => ({
        id: f.id,
        rating: f.rating,
        comment: f.comment,
        createdAt: f.createdAt,
        guestName: `${f.customer.firstName} ${(f.customer.lastName || '').charAt(0)}.`.trim(),
    }));
}

async function getHomeData() {
    const [hotelInfo, heroSlides, highlights, testimonials, facilities] = await Promise.all([
        findHotelInfo(),
        getHeroSlides(),
        getHighlights(),
        getFeaturedTestimonials(),
        prisma.facility.findMany({
            where: { isActive: true },
            select: facilitySelect,
            orderBy: ORDER_BY_DISPLAY,
            take: 4,
        }),
    ]);

    return { hotelInfo, heroSlides, highlights, testimonials, facilities };
}

// ---------------------------------------------------------------------------
// Gallery
// ---------------------------------------------------------------------------
async function getGallery(category) {
    const where = { isActive: true };

    if (category) {
        const normalized = String(category).trim().toUpperCase();
        if (!GALLERY_CATEGORIES.includes(normalized)) {
            throw new AppError('Invalid gallery category.', 400, [
                { field: 'category', message: `Allowed values: ${GALLERY_CATEGORIES.join(', ')}` },
            ]);
        }
        where.category = normalized;
    }

    return prisma.galleryImages.findMany({
        where,
        select: {
            id: true,
            title: true,
            imageUrl: true,
            altText: true,
            category: true,
            displayOrder: true,
        },
        orderBy: ORDER_BY_DISPLAY,
    });
}

// ---------------------------------------------------------------------------
// Facilities
// ---------------------------------------------------------------------------
function getFacilities() {
    return prisma.facility.findMany({
        where: { isActive: true },
        select: facilitySelect,
        orderBy: ORDER_BY_DISPLAY,
    });
}

async function getFacilityById(id) {
    const facility = await prisma.facility.findFirst({
        where: { id, isActive: true },
        select: facilitySelect,
    });
    if (!facility) {
        throw new AppError('Facility not found.', 404);
    }
    return facility;
}

// ---------------------------------------------------------------------------
// FAQs & social links
// ---------------------------------------------------------------------------
function getFaqs() {
    return prisma.faqs.findMany({
        where: { isActive: true },
        select: { id: true, question: true, answer: true, displayOrder: true },
        orderBy: ORDER_BY_DISPLAY,
    });
}

function getSocialLinks() {
    return prisma.socialLinks.findMany({
        where: { isActive: true },
        select: { id: true, platform: true, url: true },
        orderBy: { id: 'asc' },
    });
}

// ---------------------------------------------------------------------------
// Contact form -> Enquiry (public, no login)
// ---------------------------------------------------------------------------
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function createEnquiry(payload = {}) {
    const name = String(payload.name || '').trim();
    const email = String(payload.email || '').trim();
    const phone = String(payload.phone || '').trim();
    const subject = String(payload.subject || '').trim();
    const message = String(payload.message || '').trim();

    const errors = [];
    if (!name) errors.push({ field: 'name', message: 'Name is required.' });
    else if (name.length > 120) errors.push({ field: 'name', message: 'Name must be 120 characters or fewer.' });

    if (!email) errors.push({ field: 'email', message: 'Email is required.' });
    else if (!EMAIL_REGEX.test(email) || email.length > 150) {
        errors.push({ field: 'email', message: 'A valid email address is required.' });
    }

    if (phone.length > 30) errors.push({ field: 'phone', message: 'Phone must be 30 characters or fewer.' });

    if (!subject) errors.push({ field: 'subject', message: 'Subject is required.' });
    else if (subject.length > 180) errors.push({ field: 'subject', message: 'Subject must be 180 characters or fewer.' });

    if (!message) errors.push({ field: 'message', message: 'Message is required.' });
    else if (message.length > 5000) errors.push({ field: 'message', message: 'Message must be 5000 characters or fewer.' });

    if (errors.length > 0) {
        throw new AppError('Validation failed.', 400, errors);
    }

    const enquiry = await prisma.enquiry.create({
        data: { name, email, phone: phone || null, subject, message },
        select: { id: true, createdAt: true },
    });

    return enquiry;
}

module.exports = {
    GALLERY_CATEGORIES,
    getHotelInfo,
    getAbout,
    getHeroSlides,
    getHighlights,
    getFeaturedTestimonials,
    getHomeData,
    getGallery,
    getFacilities,
    getFacilityById,
    getFaqs,
    getSocialLinks,
    createEnquiry,
};