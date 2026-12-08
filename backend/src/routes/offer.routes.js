const express = require('express');
const c = require('../controllers/offer.controller');
const { authenticate, requireStaffMember, requirePermission } = require('../middlewares/auth.middleware');

const router = express.Router();
const staff = [authenticate, requireStaffMember, requirePermission('manageOffers')];

// Public
router.get('/', c.listPublic);

// Logged-in customers: check a promo code (login required so codes cannot be guessed anonymously)
router.get('/validate-code', authenticate, c.validateCode);

// Staff / Admin (declared before /:id)
router.get('/manage', ...staff, c.listManage);
router.post('/', ...staff, c.create);
router.patch('/:id/status', ...staff, c.setStatus);
router.patch('/:id', ...staff, c.update);
router.delete('/:id', ...staff, c.remove);

// Public detail (live offers only)
router.get('/:id', c.getPublic);

module.exports = router;
