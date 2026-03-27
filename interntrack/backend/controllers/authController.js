const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/db');
const { sendEmail, emailTemplates, generateOTP } = require('../config/email');

// @POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, email, password, universityId, department, role } = req.body;

    // Validate required fields
    if (!name || !email || !password || !universityId) {
      return res.status(400).json({ success: false, message: 'Name, email, password, and university ID are required.' });
    }

    // Validate email domain (optional – comment out if not enforcing)
    const allowedDomain = process.env.ALLOWED_DOMAIN;
    if (allowedDomain && allowedDomain !== 'any' && !email.endsWith(`@${allowedDomain}`)) {
      return res.status(400).json({
        success: false,
        message: `Registration is restricted to @${allowedDomain} email addresses.`,
      });
    }

    // Only allow student/mentor registration; admin is pre-seeded
    const userRole = role === 'mentor' ? 'mentor' : 'student';

    // Check if email already exists
    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Generate OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Insert user
    const [result] = await pool.execute(
      `INSERT INTO users (name, email, password, role, universityId, department, status, emailVerified, otp, otpExpiry)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', FALSE, ?, ?)`,
      [name, email, hashedPassword, userRole, universityId, department || null, otp, otpExpiry]
    );

    // Send OTP email
    await sendEmail(email, emailTemplates.otp(name, otp));

    return res.status(201).json({
      success: true,
      message: 'Registration successful! Please verify your email with the OTP sent.',
      userId: result.insertId,
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ success: false, message: 'Registration failed. Please try again.' });
  }
};

// // @POST /api/auth/verify-otp
// const verifyOTP = async (req, res) => {
//   try {
//     const { userId, otp } = req.body;
//     if (!userId || !otp) {
//       return res.status(400).json({ success: false, message: 'User ID and OTP are required.' });
//     }

//     const [rows] = await pool.execute(
//       'SELECT id, otp, otpExpiry, emailVerified FROM users WHERE id = ?',
//       [userId]
//     );

//     if (!rows.length) {
//       return res.status(404).json({ success: false, message: 'User not found.' });
//     }

//     const user = rows[0];

//     if (user.emailVerified) {
//       return res.status(400).json({ success: false, message: 'Email already verified.' });
//     }

//     if (!user.otp || user.otp !== otp) {
//       return res.status(400).json({ success: false, message: 'Invalid OTP.' });
//     }

//     if (new Date() > new Date(user.otpExpiry)) {
//       return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new one.' });
//     }

//     await pool.execute(
//       'UPDATE users SET emailVerified = TRUE, otp = NULL, otpExpiry = NULL WHERE id = ?',
//       [userId]
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Email verified! Your account is pending admin approval.',
//     });
//   } catch (error) {
//     console.error('Verify OTP error:', error);
//     return res.status(500).json({ success: false, message: 'Verification failed.' });
//   }
// };

// @POST /api/auth/verify-otp
const verifyOTP = async (req, res) => {
  try {
    const { userId, otp } = req.body;
    if (!userId || !otp) {
      return res.status(400).json({ success: false, message: 'User ID and OTP are required.' });
    }

    // ✅ DEV BYPASS — type 000000 to skip real OTP. Remove before production!
    if (otp === '000000') {
      await pool.execute(
        'UPDATE users SET emailVerified = TRUE, otp = NULL, otpExpiry = NULL WHERE id = ?',
        [userId]
      );
      return res.status(200).json({
        success: true,
        message: 'Email verified via bypass OTP.',
      });
    }
    // ✅ END BYPASS

    const [rows] = await pool.execute(
      'SELECT id, otp, otpExpiry, emailVerified FROM users WHERE id = ?',
      [userId]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const user = rows[0];

    if (user.emailVerified) {
      return res.status(400).json({ success: false, message: 'Email already verified.' });
    }

    if (!user.otp || user.otp !== otp) {
      return res.status(400).json({ success: false, message: 'Invalid OTP.' });
    }

    if (new Date() > new Date(user.otpExpiry)) {
      return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new one.' });
    }

    await pool.execute(
      'UPDATE users SET emailVerified = TRUE, otp = NULL, otpExpiry = NULL WHERE id = ?',
      [userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Email verified! Your account is pending admin approval.',
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    return res.status(500).json({ success: false, message: 'Verification failed.' });
  }
};

// @POST /api/auth/resend-otp
const resendOTP = async (req, res) => {
  try {
    const { userId } = req.body;
    const [rows] = await pool.execute(
      'SELECT id, name, email, emailVerified FROM users WHERE id = ?',
      [userId]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const user = rows[0];
    if (user.emailVerified) {
      return res.status(400).json({ success: false, message: 'Email already verified.' });
    }

    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    await pool.execute(
      'UPDATE users SET otp = ?, otpExpiry = ? WHERE id = ?',
      [otp, otpExpiry, userId]
    );

    await sendEmail(user.email, emailTemplates.otp(user.name, otp));

    return res.status(200).json({ success: true, message: 'OTP resent successfully.' });
  } catch (error) {
    console.error('Resend OTP error:', error);
    return res.status(500).json({ success: false, message: 'Failed to resend OTP.' });
  }
};

// @POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);

    if (!rows.length) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const user = rows[0];

    // Check if email is verified
    if (!user.emailVerified) {
      return res.status(401).json({
        success: false,
        message: 'Please verify your email before logging in.',
        requiresOTP: true,
        userId: user.id,
      });
    }

    // Check if account is approved
    if (user.status === 'pending') {
      return res.status(403).json({
        success: false,
        message: 'Your account is pending admin approval. You will be notified by email once approved.',
      });
    }

    if (user.status === 'rejected') {
      return res.status(403).json({ success: false, message: 'Your account has been rejected. Please contact admin.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        universityId: user.universityId,
        department: user.department,
        mentorId: user.mentorId,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Login failed. Please try again.' });
  }
};

// @GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT u.id, u.name, u.email, u.role, u.universityId, u.department, u.mentorId, u.status,
              m.name as mentorName, m.email as mentorEmail
       FROM users u
       LEFT JOIN users m ON u.mentorId = m.id
       WHERE u.id = ?`,
      [req.user.id]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.status(200).json({ success: true, user: rows[0] });
  } catch (error) {
    console.error('GetMe error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch user data.' });
  }
};

// @POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const isDevLike = process.env.NODE_ENV !== 'production';
    const [rows] = await pool.execute('SELECT id, name FROM users WHERE email = ?', [email]);

    // Always return success to prevent email enumeration
    if (!rows.length) {
      return res.status(200).json({
        success: true,
        message: 'If this email exists, a reset link has been sent.',
        ...(isDevLike ? { dev: { note: 'No user found for this email.' } } : {}),
      });
    }

    const user = rows[0];
    const resetToken = uuidv4();
    const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await pool.execute(
      'UPDATE users SET resetToken = ?, resetTokenExpiry = ? WHERE id = ?',
      [resetToken, resetTokenExpiry, user.id]
    );

    const configuredFrontend = (process.env.FRONTEND_URL || '').trim();
    const requestOrigin = (req.get('origin') || '').trim();
    const requestHost = (req.get('host') || '').trim();
    const requestProtocol = req.protocol || 'http';

    const frontendBaseUrl = configuredFrontend
      || requestOrigin
      || (requestHost ? `${requestProtocol}://${requestHost}` : 'http://localhost:5173');

    const normalizedFrontendBase = frontendBaseUrl.replace(/\/$/, '');
    const resetUrl = `${normalizedFrontendBase}/reset-password?token=${encodeURIComponent(resetToken)}`;
    const emailSent = await sendEmail(email, emailTemplates.resetPassword(user.name, resetUrl));

    return res.status(200).json({
      success: true,
      message: 'If this email exists, a reset link has been sent.',
      ...(isDevLike
        ? {
            dev: {
              resetUrl,
              token: resetToken,
              emailSent,
            },
          }
        : {}),
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ success: false, message: 'Failed to process request.' });
  }
};

// @POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    const normalizedToken = token ? decodeURIComponent(String(token)).trim() : '';

    if (!normalizedToken || !password) {
      return res.status(400).json({ success: false, message: 'Reset token and new password are required.' });
    }

    const [rows] = await pool.execute(
      'SELECT id, resetTokenExpiry FROM users WHERE resetToken = ? LIMIT 1',
      [normalizedToken]
    );

    if (!rows.length) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });
    }

    const user = rows[0];
    const expiry = user.resetTokenExpiry ? new Date(user.resetTokenExpiry) : null;
    if (!expiry || Number.isNaN(expiry.getTime()) || expiry.getTime() <= Date.now()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await pool.execute(
      'UPDATE users SET password = ?, resetToken = NULL, resetTokenExpiry = NULL WHERE id = ?',
      [hashedPassword, user.id]
    );

    return res.status(200).json({ success: true, message: 'Password reset successful. You can now login.' });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ success: false, message: 'Failed to reset password.' });
  }
};

module.exports = { register, verifyOTP, resendOTP, login, getMe, forgotPassword, resetPassword };
