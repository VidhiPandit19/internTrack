const { pool } = require('../config/db');

const internshipGuard = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT status FROM internships WHERE studentId = ? LIMIT 1',
      [req.user.id]
    );

    if (!rows.length) {
      return res.status(403).json({
        success: false,
        code: 'NO_INTERNSHIP',
        message: 'You must register your internship and get it approved before submitting logs.',
      });
    }

    if (rows[0].status !== 'admin_approved') {
      return res.status(403).json({
        success: false,
        code: 'INTERNSHIP_NOT_VERIFIED',
        message: 'Your internship is pending verification. You can submit logs once both your mentor and coordinator approve your offer letter.',
        status: rows[0].status,
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to validate internship status.' });
  }
};

module.exports = internshipGuard;
