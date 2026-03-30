const path = require('path');
const { pool } = require('../config/db');

const getWeekSubmissionDeadline = (internshipStartDate, weekNumber) => {
  const graceDays = parseInt(process.env.LOG_SUBMISSION_GRACE_DAYS || '2', 10);
  const weekStart = new Date(internshipStartDate);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() + (Number(weekNumber) - 1) * 7);

  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6 + graceDays);
  weekEnd.setHours(23, 59, 59, 999);
  return weekEnd;
};

// Helper to create notifications
const createNotification = async (userId, title, message, type = 'info') => {
  await pool.execute(
    'INSERT INTO notifications (userId, title, message, type) VALUES (?, ?, ?, ?)',
    [userId, title, message, type]
  );
};

// @GET /api/student/dashboard
const getDashboard = async (req, res) => {
  try {
    const studentId = req.user.id;

    const [logs] = await pool.execute(
      'SELECT * FROM weekly_logs WHERE studentId = ? ORDER BY weekNumber ASC',
      [studentId]
    );

    const totalWeeks = 12; // configurable
    const completedWeeks = logs.filter(l => l.status === 'approved').length;
    const progressPercent = Math.round((completedWeeks / totalWeeks) * 100);

    const stats = {
      totalSubmitted: logs.length,
      approved: logs.filter(l => l.status === 'approved').length,
      pending: logs.filter(l => l.status === 'pending').length,
      rejected: logs.filter(l => l.status === 'rejected').length,
      totalMarks: logs.reduce((sum, l) => sum + (l.marks || 0), 0),
      progressPercent,
    };

    // Get mentor info
    const [mentorRows] = await pool.execute(
      `SELECT m.id, m.name, m.email, m.department
       FROM users s
       LEFT JOIN users m ON s.mentorId = m.id
       WHERE s.id = ?`,
      [studentId]
    );

    // Recent notifications
    const [notifications] = await pool.execute(
      'SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC LIMIT 5',
      [studentId]
    );

    return res.status(200).json({
      success: true,
      stats,
      recentLogs: logs.slice(-5).reverse(),
      mentor: mentorRows[0] || null,
      notifications,
    });
  } catch (error) {
    console.error('Student dashboard error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch dashboard data.' });
  }
};

// @GET /api/student/logs
const getLogs = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = 'SELECT * FROM weekly_logs WHERE studentId = ?';
    const params = [studentId];

    if (status) { query += ' AND status = ?'; params.push(status); }
    query += ' ORDER BY weekNumber DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [logs] = await pool.execute(query, params);
    const [[{ total }]] = await pool.execute(
      `SELECT COUNT(*) as total FROM weekly_logs WHERE studentId = ? ${status ? 'AND status = ?' : ''}`,
      status ? [studentId, status] : [studentId]
    );

    return res.status(200).json({
      success: true,
      logs,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch logs.' });
  }
};

// @POST /api/student/logs
const submitLog = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { weekNumber, title, description } = req.body;

    if (!weekNumber || !title || !description) {
      return res.status(400).json({ success: false, message: 'Week number, title, and description are required.' });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'File attachment is mandatory. Please upload proof of work (screenshots, report, certificate etc.)',
      });
    }

    const [internshipRows] = await pool.execute(
      `SELECT id, startDate, endDate, status
       FROM internships
       WHERE studentId = ?
       LIMIT 1`,
      [studentId]
    );

    if (!internshipRows.length || internshipRows[0].status !== 'admin_approved') {
      return res.status(403).json({
        success: false,
        code: 'INTERNSHIP_NOT_VERIFIED',
        message: 'Your internship is pending verification. You can submit logs once both your mentor and coordinator approve your offer letter.',
      });
    }

    const internship = internshipRows[0];
    const startDate = new Date(internship.startDate);
    const endDate = new Date(internship.endDate);
    const maxWeeks = Math.max(1, Math.floor((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 7)) + 1);
    if (Number(weekNumber) > maxWeeks) {
      return res.status(400).json({
        success: false,
        message: `Week number exceeds internship duration. Maximum allowed week is ${maxWeeks}.`,
      });
    }

    const submissionDeadline = getWeekSubmissionDeadline(internship.startDate, weekNumber);
    if (new Date() > submissionDeadline) {
      return res.status(400).json({
        success: false,
        code: 'LOG_SUBMISSION_DEADLINE_PASSED',
        message: `Week ${weekNumber} submission deadline has passed. Please contact your mentor/coordinator.`,
        deadline: submissionDeadline.toISOString(),
      });
    }

    // Check if log for this week already exists
    const [existing] = await pool.execute(
      'SELECT id FROM weekly_logs WHERE studentId = ? AND weekNumber = ?',
      [studentId, weekNumber]
    );
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: `A log for Week ${weekNumber} already exists.`,
      });
    }

    const file = req.file.filename;
    const fileName = req.file.originalname;
    const fileSize = req.file.size;
    const fileType = req.file.mimetype;
    const internshipMentorReviewed = req.body.internshipMentorReviewed === 'true';

    const [result] = await pool.execute(
      `INSERT INTO weekly_logs (
        studentId, internshipId, weekNumber, title, description, file, fileName, fileSize, fileType, internshipMentorReviewed
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        studentId,
        internship.id,
        weekNumber,
        title,
        description,
        file,
        fileName,
        fileSize,
        fileType,
        internshipMentorReviewed,
      ]
    );

    // Notify mentor if assigned
    const [studentRows] = await pool.execute(
      'SELECT mentorId FROM users WHERE id = ?',
      [studentId]
    );

    if (studentRows[0]?.mentorId) {
      const mentorId = studentRows[0].mentorId;
      await createNotification(
        mentorId,
        'New Log Submitted',
        `${req.user.name} submitted Week ${weekNumber} internship log.`,
        'info'
      );
    }

    return res.status(201).json({
      success: true,
      message: 'Log submitted successfully.',
      logId: result.insertId,
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: `A log for Week ${req.body.weekNumber} already exists. Only one log per week is allowed.`,
      });
    }
    console.error('Submit log error:', error);
    return res.status(500).json({ success: false, message: 'Failed to submit log.' });
  }
};

// @GET /api/student/logs/:id
const getLog = async (req, res) => {
  try {
    const studentId = req.user.id;
    const [rows] = await pool.execute(
      'SELECT * FROM weekly_logs WHERE id = ? AND studentId = ?',
      [req.params.id, studentId]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Log not found.' });
    }

    return res.status(200).json({ success: true, log: rows[0] });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch log.' });
  }
};

// @PUT /api/student/logs/:id
const updateLog = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { title, description } = req.body;

    const [rows] = await pool.execute(
      `SELECT id, status, rejectionDeadlineAt
       FROM weekly_logs
       WHERE id = ? AND studentId = ?`,
      [req.params.id, studentId]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Log not found.' });
    }

    const log = rows[0];

    if (log.status !== 'rejected') {
      return res.status(403).json({
        success: false,
        message: 'Log editing is locked after submission. Only rejected logs can be resubmitted within 24 hours.',
      });
    }

    if (!log.rejectionDeadlineAt || new Date() > new Date(log.rejectionDeadlineAt)) {
      return res.status(400).json({
        success: false,
        code: 'RESUBMISSION_WINDOW_EXPIRED',
        message: 'Resubmission window expired. Rejected logs must be resubmitted within 24 hours of mentor rejection.',
      });
    }

    if (!title || !description || String(description).trim().length < 50) {
      return res.status(400).json({
        success: false,
        message: 'Title and description are required. Description must be at least 50 characters.',
      });
    }

    const file = req.file ? req.file.filename : undefined;
    const fileName = req.file ? req.file.originalname : undefined;
    const fileSize = req.file ? req.file.size : undefined;
    const fileType = req.file ? req.file.mimetype : undefined;

    let query = 'UPDATE weekly_logs SET title = ?, description = ?, status = "pending", rejectionDeadlineAt = NULL';
    const params = [title, description];

    if (file) {
      query += ', file = ?, fileName = ?, fileSize = ?, fileType = ?';
      params.push(file, fileName, fileSize, fileType);
    }

    query += ' WHERE id = ? AND studentId = ?';
    params.push(req.params.id, studentId);

    await pool.execute(query, params);

    return res.status(200).json({
      success: true,
      message: 'Rejected log resubmitted successfully for mentor review.',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update log.' });
  }
};

// @GET /api/student/notifications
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

// @PUT /api/student/notifications/read
const markNotificationsRead = async (req, res) => {
  try {
    await pool.execute(
      'UPDATE notifications SET isRead = TRUE WHERE userId = ?',
      [req.user.id]
    );
    return res.status(200).json({ success: true, message: 'Notifications marked as read.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update notifications.' });
  }
};

module.exports = { getDashboard, getLogs, submitLog, getLog, updateLog, getNotifications, markNotificationsRead };
