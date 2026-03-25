const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { getOfferLetterFile } = require('../controllers/internshipController');

router.get('/offer-letter/:filename', authenticate, authorize('student', 'mentor', 'admin'), getOfferLetterFile);

module.exports = router;
