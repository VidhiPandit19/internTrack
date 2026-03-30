const { pool } = require('../config/db');
const { sendEmail, emailTemplates } = require('../config/email');
const { getPlagiarismInsightForLog } = require('../utils/plagiarism');

// Helper to create notifications
const createNotification = async (userId, title, message, type = 'info') => {
  await pool.execute(
    'INSERT INTO notifications (userId, title, message, type) VALUES (?, ?, ?, ?)',
    [userId, title, message, type]
  );
};

// @GET /api/mentor/dashboard
const getDashboard = async (req, res) => {
  try {
    const mentorId = req.user.id;

    // Assigned students
    const [students] = await pool.execute(
      `SELECT id, name, email, universityId, department
       FROM users WHERE mentorId = ? AND role = 'student' AND status = 'approved'`,
      [mentorId]
    );

    const studentIds = students.map(s => s.id);

    let stats = { totalStudents: students.length, totalLogs: 0, pendingReviews: 0, approvedLogs: 0 };
    let recentLogs = [];

    if (studentIds.length > 0) {
      const placeholders = studentIds.map(() => '?').join(',');

      const [[logCount]] = await pool.execute(
        `SELECT COUNT(*) as count FROM weekly_logs WHERE studentId IN (${placeholders})`,
        studentIds
      );
      const [[pendingCount]] = await pool.execute(
        `SELECT COUNT(*) as count FROM weekly_logs WHERE studentId IN (${placeholders}) AND status = 'pending'`,
        studentIds
      );
      const [[approvedCount]] = await pool.execute(
        `SELECT COUNT(*) as count FROM weekly_logs WHERE studentId IN (${placeholders}) AND status = 'approved'`,
        studentIds
      );

      const [recent] = await pool.execute(
        `SELECT wl.*, s.name as studentName, s.universityId
         FROM weekly_logs wl
         JOIN users s ON wl.studentId = s.id
         WHERE wl.studentId IN (${placeholders})
         ORDER BY wl.createdAt DESC LIMIT 5`,
        studentIds
      );

      stats = {
        totalStudents: students.length,
        totalLogs: logCount.count,
        pendingReviews: pendingCount.count,
        approvedLogs: approvedCount.count,
      };
      recentLogs = recent;
    }

    const [notifications] = await pool.execute(
      'SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC LIMIT 5',
      [mentorId]
    );

    return res.status(200).json({ success: true, stats, students, recentLogs, notifications });
  } catch (error) {
    console.error('Mentor dashboard error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch dashboard data.' });
  }
};

// @GET /api/mentor/students
const getStudents = async (req, res) => {
  try {
    const mentorId = req.user.id;
    const [students] = await pool.execute(
      `SELECT u.id, u.name, u.email, u.universityId, u.department, u.createdAt,
              COUNT(wl.id) as totalLogs,
              SUM(CASE WHEN wl.status = 'approved' THEN 1 ELSE 0 END) as approvedLogs,
              SUM(CASE WHEN wl.status = 'pending' THEN 1 ELSE 0 END) as pendingLogs
       FROM users u
       LEFT JOIN weekly_logs wl ON wl.studentId = u.id
       WHERE u.mentorId = ? AND u.role = 'student' AND u.status = 'approved'
       GROUP BY u.id`,
      [mentorId]
    );
    return res.status(200).json({ success: true, students });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch students.' });
  }
};

// @GET /api/mentor/logs
const getLogs = async (req, res) => {
  try {
    const mentorId = req.user.id;
    const { status, studentId, page = 1, limit = 15 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // Verify student belongs to this mentor if filtering by student
    if (studentId) {
      const [check] = await pool.execute(
        "SELECT id FROM users WHERE id = ? AND mentorId = ? AND role = 'student'",
        [studentId, mentorId]
      );
      if (!check.length) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }
    }

    let query = `
      SELECT wl.*, s.name as studentName, s.universityId, s.department
      FROM weekly_logs wl
      JOIN users s ON wl.studentId = s.id
      WHERE s.mentorId = ?
    `;
    const params = [mentorId];

    if (status) { query += ' AND wl.status = ?'; params.push(status); }
    if (studentId) { query += ' AND wl.studentId = ?'; params.push(studentId); }

    query += ' ORDER BY wl.createdAt DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [logs] = await pool.execute(query, params);

    const [comparisonPool] = await pool.execute(
      `SELECT wl.id, wl.studentId, wl.weekNumber, wl.description, s.name as studentName
       FROM weekly_logs wl
       JOIN users s ON s.id = wl.studentId
       WHERE s.mentorId = ?`,
      [mentorId]
    );

    const logsWithSimilarity = logs.map((log) => ({
      ...log,
      plagiarism: getPlagiarismInsightForLog(log, comparisonPool),
    }));

    return res.status(200).json({ success: true, logs: logsWithSimilarity });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch logs.' });
  }
};

// @GET /api/mentor/logs/:id
const getLog = async (req, res) => {
  try {
    const mentorId = req.user.id;
    const [rows] = await pool.execute(
      `SELECT wl.*, s.name as studentName, s.email as studentEmail, s.universityId
       FROM weekly_logs wl
       JOIN users s ON wl.studentId = s.id
       WHERE wl.id = ? AND s.mentorId = ?`,
      [req.params.id, mentorId]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Log not found or access denied.' });
    }

    const log = rows[0];

    const [comparisonPool] = await pool.execute(
      `SELECT wl.id, wl.studentId, wl.weekNumber, wl.description, s.name as studentName
       FROM weekly_logs wl
       JOIN users s ON s.id = wl.studentId
       WHERE s.mentorId = ?`,
      [mentorId]
    );

    const plagiarism = getPlagiarismInsightForLog(log, comparisonPool);

    return res.status(200).json({ success: true, log: { ...log, plagiarism } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch log.' });
  }
};

// @PUT /api/mentor/logs/:id/review
const reviewLog = async (req, res) => {
  try {
    const mentorId = req.user.id;
    const { status, feedback, marks } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected.' });
    }

    // Verify access
    const [rows] = await pool.execute(
      `SELECT wl.id, wl.weekNumber, s.id as studentId, s.name as studentName, s.email as studentEmail
       FROM weekly_logs wl
       JOIN users s ON wl.studentId = s.id
       WHERE wl.id = ? AND s.mentorId = ?`,
      [req.params.id, mentorId]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Log not found or access denied.' });
    }

    const log = rows[0];

    await pool.execute(
      `UPDATE weekly_logs
       SET status = ?, feedback = ?, marks = ?, reviewedAt = NOW(),
           rejectionDeadlineAt = CASE WHEN ? = 'rejected' THEN DATE_ADD(NOW(), INTERVAL 24 HOUR) ELSE NULL END
       WHERE id = ?`,
      [status, feedback || null, marks !== undefined ? marks : null, status, req.params.id]
    );

    // Notify student
    await createNotification(
      log.studentId,
      `Week ${log.weekNumber} Log ${status === 'approved' ? 'Approved ✅' : 'Needs Revision ⚠️'}`,
      feedback ? `Feedback: ${feedback}` : `Your Week ${log.weekNumber} log has been ${status}.`,
      status === 'approved' ? 'success' : 'warning'
    );

    // Send email notification
    sendEmail(
      log.studentEmail,
      emailTemplates.logReviewed(log.studentName, log.weekNumber, status, feedback)
    );

    return res.status(200).json({ success: true, message: `Log ${status} successfully.` });
  } catch (error) {
    console.error('Review log error:', error);
    return res.status(500).json({ success: false, message: 'Failed to review log.' });
  }
};

// @GET /api/mentor/notifications
const getNotifications = async (req, res) => {
  try {
    const [notifications] = await pool.execute(
      'SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC LIMIT 20',
      [req.user.id]
    );
    return res.status(200).json({ success: true, notifications });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch notifications.' });
  }
};

// @PUT /api/mentor/notifications/read
const markNotificationsRead = async (req, res) => {
  try {
    await pool.execute('UPDATE notifications SET isRead = TRUE WHERE userId = ?', [req.user.id]);
    return res.status(200).json({ success: true });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update notifications.' });
  }
};

module.exports = { getDashboard, getStudents, getLogs, getLog, reviewLog, getNotifications, markNotificationsRead };
