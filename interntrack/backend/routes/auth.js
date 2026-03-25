const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  register, verifyOTP, resendOTP, login, getMe, forgotPassword, resetPassword
} = require('../controllers/authController');

router.post('/register', register);
router.post('/verify-otp', verifyOTP);
router.post('/resend-otp', resendOTP);
router.post('/login', login);
router.get('/me', authenticate, getMe);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

module.exports = router;
