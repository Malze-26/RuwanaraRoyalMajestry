const express = require('express');
const c = require('../controllers/marketing.controller');
const { authenticate, requireStaffMember, requirePermission } = require('../middlewares/auth.middleware');

const router = express.Router();
router.use(authenticate, requireStaffMember, requirePermission('manageOffers'));

router.get('/audience', c.audience);
router.post('/offers/:id/send-email', c.sendOffer);

module.exports = router;
