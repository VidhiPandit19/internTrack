const { pool } = require('../config/db');
const { sendEmail, emailTemplates } = require('../config/email');

// @GET /api/admin/dashboard
const getDashboard = async (req, res) => {
  try {
    const [[students]] = await pool.execute(
      "SELECT COUNT(*) as count FROM users WHERE role = 'student' AND status = 'approved'"
    );
    const [[mentors]] = await pool.execute(
      "SELECT COUNT(*) as count FROM users WHERE role = 'mentor' AND status = 'approved'"
    );
    const [[totalLogs]] = await pool.execute('SELECT COUNT(*) as count FROM weekly_logs');
    const [[pendingLogs]] = await pool.execute(
      "SELECT COUNT(*) as count FROM weekly_logs WHERE status = 'pending'"
    );
    const [[pendingUsers]] = await pool.execute(
      "SELECT COUNT(*) as count FROM users WHERE status = 'pending' AND emailVerified = TRUE"
    );
    const [[unassigned]] = await pool.execute(
      "SELECT COUNT(*) as count FROM users WHERE role = 'student' AND status = 'approved' AND mentorId IS NULL"
    );

    // Recent activity
    const [recentLogs] = await pool.execute(
      `SELECT wl.id, wl.weekNumber, wl.status, wl.createdAt,
              s.name as studentName, s.universityId
       FROM weekly_logs wl
       JOIN users s ON wl.studentId = s.id
       ORDER BY wl.createdAt DESC LIMIT 5`
    );

    return res.status(200).json({
      success: true,
      stats: {
        students: students.count,
        mentors: mentors.count,
        totalLogs: totalLogs.count,
        pendingLogs: pendingLogs.count,
        pendingUsers: pendingUsers.count,
        unassignedStudents: unassigned.count,
      },
      recentLogs,
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch dashboard data.' });
  }
};

// @GET /api/admin/users
const getUsers = async (req, res) => {
  try {
    const { role, status, search, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = `
      SELECT u.id, u.name, u.email, u.role, u.universityId, u.department, 
             u.status, u.emailVerified, u.createdAt,
             m.name as mentorName, m.id as mentorId
      FROM users u
      LEFT JOIN users m ON u.mentorId = m.id
      WHERE u.role != 'admin'
    `;
    const params = [];

    if (role) { query += ' AND u.role = ?'; params.push(role); }
    if (status) { query += ' AND u.status = ?'; params.push(status); }
    if (search) {
      query += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.universityId LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const [countResult] = await pool.execute(
      `SELECT COUNT(*) as total FROM users u WHERE u.role != 'admin' ${role ? 'AND u.role = ?' : ''} ${status ? 'AND u.status = ?' : ''} ${search ? 'AND (u.name LIKE ? OR u.email LIKE ? OR u.universityId LIKE ?)' : ''}`,
      params
    );

    query += ' ORDER BY u.createdAt DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [users] = await pool.execute(query, params);

    return res.status(200).json({
      success: true,
      users,
      pagination: {
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(countResult[0].total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Get users error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch users.' });
  }
};

// @PUT /api/admin/users/:id/approve
const approveUser = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute('SELECT id, name, email, status FROM users WHERE id = ?', [id]);

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    await pool.execute("UPDATE users SET status = 'approved' WHERE id = ?", [id]);

    // Send approval email
    sendEmail(rows[0].email, emailTemplates.accountApproved(rows[0].name));

    // Create notification
    await createNotification(id, 'Account Approved', 'Your account has been approved. You can now login to InternTrack.', 'success');

    return res.status(200).json({ success: true, message: 'User approved successfully.' });
  } catch (error) {
    console.error('Approve user error:', error);
    return res.status(500).json({ success: false, message: 'Failed to approve user.' });
  }
};

// @PUT /api/admin/users/:id/reject
const rejectUser = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.execute("UPDATE users SET status = 'rejected' WHERE id = ?", [id]);
    return res.status(200).json({ success: true, message: 'User rejected.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to reject user.' });
  }
};

// @GET /api/admin/mentors
const getMentors = async (req, res) => {
  try {
    const [mentors] = await pool.execute(
      `SELECT u.id, u.name, u.email, u.department,
              COUNT(s.id) as studentCount
       FROM users u
       LEFT JOIN users s ON s.mentorId = u.id AND s.role = 'student'
       WHERE u.role = 'mentor' AND u.status = 'approved'
       GROUP BY u.id
       ORDER BY u.name`
    );
    return res.status(200).json({ success: true, mentors });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch mentors.' });
  }
};

// @PUT /api/admin/students/:id/assign-mentor
const assignMentor = async (req, res) => {
  try {
    const { id } = req.params;
    const { mentorId } = req.body;

    if (!mentorId) {
      return res.status(400).json({ success: false, message: 'Mentor ID is required.' });
    }

    // Verify mentor exists and is approved
    const [mentorRows] = await pool.execute(
      "SELECT id FROM users WHERE id = ? AND role = 'mentor' AND status = 'approved'",
      [mentorId]
    );
    if (!mentorRows.length) {
      return res.status(404).json({ success: false, message: 'Mentor not found.' });
    }

    await pool.execute('UPDATE users SET mentorId = ? WHERE id = ?', [mentorId, id]);

    return res.status(200).json({ success: true, message: 'Mentor assigned successfully.' });
  } catch (error) {
    console.error('Assign mentor error:', error);
    return res.status(500).json({ success: false, message: 'Failed to assign mentor.' });
  }
};

// @PUT /api/admin/students/:id/remove-mentor
const removeMentor = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.execute('UPDATE users SET mentorId = NULL WHERE id = ?', [id]);
    return res.status(200).json({ success: true, message: 'Mentor removed.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to remove mentor.' });
  }
};

// @GET /api/admin/logs
const getAllLogs = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = `
      SELECT wl.*, s.name as studentName, s.universityId, s.department,
             m.name as mentorName
      FROM weekly_logs wl
      JOIN users s ON wl.studentId = s.id
      LEFT JOIN users m ON s.mentorId = m.id
      WHERE 1=1
    `;
    const params = [];

    if (status) { query += ' AND wl.status = ?'; params.push(status); }
    if (search) {
      query += ' AND (s.name LIKE ? OR s.universityId LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY wl.createdAt DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [logs] = await pool.execute(query, params);
    return res.status(200).json({ success: true, logs });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch logs.' });
  }
};

// @DELETE /api/admin/users/:id
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.execute('DELETE FROM users WHERE id = ? AND role != "admin"', [id]);
    return res.status(200).json({ success: true, message: 'User deleted.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete user.' });
  }
};

// Helper to create notifications
const createNotification = async (userId, title, message, type = 'info') => {
  try {
    await pool.execute(
      'INSERT INTO notifications (userId, title, message, type) VALUES (?, ?, ?, ?)',
      [userId, title, message, type]
    );
  } catch (e) {
    console.error('Notification creation failed:', e);
  }
};

module.exports = {
  getDashboard, getUsers, approveUser, rejectUser,
  getMentors, assignMentor, removeMentor, getAllLogs, deleteUser,
};
