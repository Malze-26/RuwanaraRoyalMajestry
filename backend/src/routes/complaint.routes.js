const express = require('express');
const complaintController = require('../controllers/complaint.controller');
const { authenticate, authorize, requireStaffMember, requirePermission } = require('../middlewares/auth.middleware');
const { ROLES } = require('../constants');

const router = express.Router();

router.use(authenticate);

router.post('/', authorize(ROLES.CUSTOMER), complaintController.createComplaint);
router.get('/my', authorize(ROLES.CUSTOMER), complaintController.listMyComplaints);

router.get('/', requireStaffMember, requirePermission('manageEnquiries'), complaintController.listAllComplaints);
router.patch('/:id', requireStaffMember, requirePermission('manageEnquiries'), complaintController.updateComplaint);

module.exports = router;
