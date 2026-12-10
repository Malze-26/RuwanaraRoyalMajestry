const express = require('express');
const prisma = require('../config/db');
const { sendSuccess } = require('../utils/apiResponse');

const router = express.Router();

// Health check endpoint (Member 9)
router.get('/health', async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return sendSuccess(res, {
      message: 'Ruwanara Royal Majestry API is healthy',
      data: {
        status: 'UP',
        database: 'CONNECTED',
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    return next(error);
  }
});

// ============================================================================
// Module Route Mount Points (Uncomment & mount as each member completes work)
// ============================================================================
// Member 1 - Public Website & Hotel Information:
router.use('/public', require('./public.routes'));
//
// Member 2 — Customer Accounts & CRM:
router.use('/auth', require('./auth.routes'));
router.use('/customers', require('./customer.routes'));
router.use('/enquiries', require('./enquiry.routes'));
router.use('/feedback', require('./feedback.routes'));
router.use('/complaints', require('./complaint.routes'));
//
//Member 3 — Room Information & Management:
router.use('/rooms', require('./room.routes'));
//
// Member 4 — Room Booking & Payment Management:
router.use('/room-bookings', require('./roomBooking.routes'));
router.use('/room-assignments', require('./roomAssignment.routes'));
router.use('/payments', require('./payment.routes'));
//
// Member 5 — Wedding & Conference Reservations:
router.use('/halls', require('./hall.routes'));
router.use('/hall-reservations', require('./hallReservation.routes'));
router.use('/hall-visits', require('./hallVisit.routes'));
//
// Member 6 — Restaurant, Bar & Facilities:
router.use('/restaurants', require('./restaurant.routes'));
router.use('/menus', require('./menu.routes'));
router.use('/facilities', require('./facility.routes'));
//
// Member 7 — Staff Dashboard & Reports:
router.use('/staff', require('./staff.routes'));
router.use('/roles', require('./role.routes'));
router.use('/reports', require('./report.routes'));
//
// Member 8 — Notifications & Digital Marketing:
router.use('/notifications', require('./notification.routes'));
router.use('/offers', require('./offer.routes'));
router.use('/marketing', require('./marketing.routes'));
//
// Admin photo uploads (Cloudinary signed uploads):
router.use('/uploads', require('./upload.routes'));

module.exports = router;