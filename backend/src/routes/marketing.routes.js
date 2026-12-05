const express = require('express');
const c = require('../controllers/marketing.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();
router.use(authenticate, authorize('STAFF', 'ADMIN'));

router.get('/audience', c.audience);
router.post('/offers/:id/send-email', c.sendOffer);

module.exports = router;
