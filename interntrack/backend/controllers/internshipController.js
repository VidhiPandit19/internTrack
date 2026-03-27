const path = require('path');
const { pool } = require('../config/db');
const { sendEmail, emailTemplates } = require('../config/email');

const STUDENT_EDITABLE_AFTER_REJECTION = new Set([
  'internshipProject',
  'industryMentorName',
  'industryMentorEmail',
  'industryMentorPhone',
  'industryMentorDesig',
]);

const sanitizeWebsiteDomain = (website) => {
  if (!website) return '';
  try {
    const normalized = website.startsWith('http') ? website : `https://${website}`;
    return new URL(normalized).hostname;
  } catch {
    return '';
  }
};

const createNotification = async (userId, title, message, type = 'info') => {
  await pool.execute(
    'INSERT INTO notifications (userId, title, message, type) VALUES (?, ?, ?, ?)',
    [userId, title, message, type]
  );
};

const addTimeline = async (internshipId, actorId, actorRole, action, remarks = null) => {
  await pool.execute(
    'INSERT INTO internship_timeline (internshipId, actorId, actorRole, action, remarks) VALUES (?, ?, ?, ?, ?)',
    [internshipId, actorId, actorRole, action, remarks]
  );
};

const validateInternship = (payload) => {
  const errors = [];

  if (!payload.companyName || payload.companyName.trim().length < 2) {
    errors.push('Company name must be at least 2 characters.');
  }
  if (!payload.companyType) {
    errors.push('Company type is required.');
  }
  if (!payload.internshipRole) {
    errors.push('Internship role is required.');
  }
  if (!payload.internshipProject || payload.internshipProject.trim().length < 100) {
    errors.push('Project description must be at least 100 characters.');
  }
  if (!payload.internshipMode) {
    errors.push('Internship mode is required.');
  }
  if (!payload.startDate || !payload.endDate) {
    errors.push('Start and end date are required.');
  }

  const startDate = payload.startDate ? new Date(payload.startDate) : null;
  const endDate = payload.endDate ? new Date(payload.endDate) : null;
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  if (startDate && Number.isNaN(startDate.getTime())) {
    errors.push('Start date is invalid.');
  }
  if (endDate && Number.isNaN(endDate.getTime())) {
    errors.push('End date is invalid.');
  }
  if (startDate && endDate) {
    const diffDays = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
    if (endDate <= startDate) {
      errors.push('End date must be after start date.');
    }
    if (diffDays < 28) {
      errors.push('Internship duration must be at least 4 weeks.');
    }
  }
  if (startDate && startDate < sixMonthsAgo) {
    errors.push('Start date must be within the last 6 months or in the future.');
  }

  if (!payload.industryMentorName || payload.industryMentorName.trim().length < 3) {
    errors.push('Industry mentor name must be at least 3 characters.');
  }

  return errors;
};

const mapInternshipModel = (row) => ({
  ...row,
  companyLogo: row.companyWebsite
    ? `https://www.google.com/s2/favicons?domain=${sanitizeWebsiteDomain(row.companyWebsite)}&sz=64`
    : null,
});

const submitInternship = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Offer letter is mandatory. Only PDF up to 5MB is allowed.',
      });
    }

    const [existing] = await pool.execute(
      'SELECT id FROM internships WHERE studentId = ? LIMIT 1',
      [req.user.id]
    );
    if (existing.length) {
      return res.status(409).json({
        success: false,
        message: 'Internship already exists. Use update/resubmit endpoint instead.',
      });
    }

    const payload = req.body;
    const validationErrors = validateInternship(payload);
    if (validationErrors.length) {
      return res.status(400).json({ success: false, message: validationErrors[0], errors: validationErrors });
    }

    const [studentRows] = await pool.execute(
      'SELECT mentorId FROM users WHERE id = ? AND role = "student" LIMIT 1',
      [req.user.id]
    );
    if (!studentRows.length) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }
    if (!studentRows[0].mentorId) {
      return res.status(400).json({ success: false, message: 'Please contact admin to assign a mentor before submitting internship details.' });
    }

    const [result] = await pool.execute(
      `INSERT INTO internships (
        studentId, companyName, companyWebsite, companyAddress, companyCity, companyState,
        companyCountry, companyType, companySector, internshipRole, internshipProject,
        internshipMode, startDate, endDate, stipend, stipendCurrency,
        industryMentorName, industryMentorEmail, industryMentorPhone, industryMentorDesig,
        offerLetterFile, offerLetterFileName, offerLetterSize, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        req.user.id,
        payload.companyName,
        payload.companyWebsite || null,
        payload.companyAddress || null,
        payload.companyCity || null,
        payload.companyState || null,
        payload.companyCountry || 'India',
        payload.companyType,
        payload.companySector || null,
        payload.internshipRole,
        payload.internshipProject,
        payload.internshipMode,
        payload.startDate,
        payload.endDate,
        payload.stipend ? Number(payload.stipend) : 0,
        payload.stipendCurrency || 'INR',
        payload.industryMentorName,
        payload.industryMentorEmail || null,
        payload.industryMentorPhone || null,
        payload.industryMentorDesig || null,
        req.file.filename,
        req.file.originalname,
        req.file.size,
      ]
    );

    const internshipId = result.insertId;
    await addTimeline(internshipId, req.user.id, 'student', 'submitted', 'Initial internship submission');

    const mentorId = studentRows[0].mentorId;
    await createNotification(
      mentorId,
      'New Internship Verification Request',
      `${req.user.name} submitted internship details and offer letter for your review.`,
      'info'
    );

    const [mentorRows] = await pool.execute(
      'SELECT name, email FROM users WHERE id = ? LIMIT 1',
      [mentorId]
    );

    if (mentorRows.length) {
      sendEmail(
        mentorRows[0].email,
        emailTemplates.internshipSubmittedForMentor(mentorRows[0].name, req.user.name)
      );
    }

    return res.status(201).json({
      success: true,
      message: 'Internship submitted successfully. Waiting for mentor verification.',
      internshipId,
    });
  } catch (error) {
    console.error('submitInternship error:', error);
    return res.status(500).json({ success: false, message: 'Failed to submit internship.' });
  }
};

const getOwnInternship = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT i.*, s.name AS studentName, s.universityId, s.department,
              m.name AS mentorVerifiedByName, a.name AS adminVerifiedByName
       FROM internships i
       JOIN users s ON s.id = i.studentId
       LEFT JOIN users m ON m.id = i.mentorVerifiedBy
       LEFT JOIN users a ON a.id = i.adminVerifiedBy
       WHERE i.studentId = ? LIMIT 1`,
      [req.user.id]
    );

    if (!rows.length) {
      return res.status(200).json({ success: true, internship: null, timeline: [] });
    }

    const internship = mapInternshipModel(rows[0]);

    const [timeline] = await pool.execute(
      `SELECT t.*, u.name as actorName
       FROM internship_timeline t
       JOIN users u ON u.id = t.actorId
       WHERE t.internshipId = ?
       ORDER BY t.createdAt ASC`,
      [internship.id]
    );

    return res.status(200).json({ success: true, internship, timeline });
  } catch (error) {
    console.error('getOwnInternship error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch internship details.' });
  }
};

const updateOwnInternship = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM internships WHERE studentId = ? LIMIT 1',
      [req.user.id]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Internship record not found.' });
    }

    const existing = rows[0];
    if (!['mentor_rejected', 'admin_rejected'].includes(existing.status)) {
      return res.status(400).json({ success: false, message: 'Submitted internship details are locked. You can edit only after rejection.' });
    }

    if (existing.resubmissionCount >= 3) {
      return res.status(429).json({ success: false, message: 'Maximum resubmission limit reached (3).' });
    }

    const payload = req.body;
    const nextValues = { ...existing };

    Object.keys(payload).forEach((key) => {
      if (STUDENT_EDITABLE_AFTER_REJECTION.has(key)) {
        nextValues[key] = payload[key];
      }
    });

    const validationErrors = validateInternship(nextValues);
    if (validationErrors.length) {
      return res.status(400).json({ success: false, message: validationErrors[0], errors: validationErrors });
    }

    const offerLetterFile = req.file ? req.file.filename : existing.offerLetterFile;
    const offerLetterFileName = req.file ? req.file.originalname : existing.offerLetterFileName;
    const offerLetterSize = req.file ? req.file.size : existing.offerLetterSize;

    const nextResubmissionCount = existing.resubmissionCount + 1;

    await pool.execute(
      `UPDATE internships SET
        companyWebsite = ?, companyAddress = ?, companyCity = ?, companyState = ?, companyCountry = ?,
        companySector = ?, internshipProject = ?, industryMentorName = ?, industryMentorEmail = ?,
        industryMentorPhone = ?, industryMentorDesig = ?, offerLetterFile = ?, offerLetterFileName = ?,
        offerLetterSize = ?, status = 'pending', mentorVerifiedAt = NULL, mentorVerifiedBy = NULL,
        mentorRemarks = NULL, adminVerifiedAt = NULL, adminVerifiedBy = NULL, adminRemarks = NULL,
        resubmissionCount = ?
       WHERE id = ?`,
      [
        nextValues.companyWebsite || null,
        nextValues.companyAddress || null,
        nextValues.companyCity || null,
        nextValues.companyState || null,
        nextValues.companyCountry || 'India',
        nextValues.companySector || null,
        nextValues.internshipProject,
        nextValues.industryMentorName,
        nextValues.industryMentorEmail || null,
        nextValues.industryMentorPhone || null,
        nextValues.industryMentorDesig || null,
        offerLetterFile,
        offerLetterFileName,
        offerLetterSize,
        nextResubmissionCount,
        existing.id,
      ]
    );

    await addTimeline(existing.id, req.user.id, 'student', 'resubmitted', payload.remarks || 'Resubmitted after edits');

    const [studentRows] = await pool.execute(
      'SELECT mentorId FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );

    if (studentRows[0]?.mentorId) {
      await createNotification(
        studentRows[0].mentorId,
        'Internship Resubmitted',
        `${req.user.name} has resubmitted internship details after corrections.`,
        'info'
      );

      const [mentorRows] = await pool.execute(
        'SELECT name, email FROM users WHERE id = ? LIMIT 1',
        [studentRows[0].mentorId]
      );
      if (mentorRows.length) {
        sendEmail(
          mentorRows[0].email,
          emailTemplates.internshipResubmittedForMentor(mentorRows[0].name, req.user.name)
        );
      }
    }

    const [admins] = await pool.execute(
      "SELECT id FROM users WHERE role = 'admin' AND status = 'approved'"
    );
    for (const admin of admins) {
      await createNotification(
        admin.id,
        'Internship Resubmitted',
        `${req.user.name} has resubmitted internship details after rejection.`,
        'info'
      );
    }

    return res.status(200).json({ success: true, message: 'Internship updated and resubmitted for verification.' });
  } catch (error) {
    console.error('updateOwnInternship error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update internship.' });
  }
};

const getMentorInternships = async (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT i.*, u.name AS studentName, u.universityId, u.department
      FROM internships i
      JOIN users u ON u.id = i.studentId
      WHERE u.mentorId = ?
    `;
    const params = [req.user.id];

    if (status) {
      // Backward/flow-compatible mapping for approved filters.
      if (status === 'mentor_approved') {
        query += " AND i.status IN ('mentor_approved', 'admin_approved', 'approved')";
      } else if (status === 'admin_approved') {
        query += " AND i.status IN ('admin_approved', 'approved')";
      } else {
        query += ' AND i.status = ?';
        params.push(status);
      }
    }

    query += ' ORDER BY i.submittedAt DESC';

    const [rows] = await pool.execute(query, params);
    return res.status(200).json({ success: true, internships: rows.map(mapInternshipModel) });
  } catch (error) {
    console.error('getMentorInternships error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch internships.' });
  }
};

const getMentorInternshipById = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT i.*, u.name AS studentName, u.universityId, u.department, u.email AS studentEmail,
              m.name AS mentorVerifiedByName, a.name AS adminVerifiedByName
       FROM internships i
       JOIN users u ON u.id = i.studentId
       LEFT JOIN users m ON m.id = i.mentorVerifiedBy
       LEFT JOIN users a ON a.id = i.adminVerifiedBy
       WHERE i.id = ? AND u.mentorId = ? LIMIT 1`,
      [req.params.id, req.user.id]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Internship not found or access denied.' });
    }

    const internship = mapInternshipModel(rows[0]);
    const [timeline] = await pool.execute(
      `SELECT t.*, u.name as actorName
       FROM internship_timeline t
       JOIN users u ON u.id = t.actorId
       WHERE t.internshipId = ?
       ORDER BY t.createdAt ASC`,
      [internship.id]
    );

    return res.status(200).json({ success: true, internship, timeline });
  } catch (error) {
    console.error('getMentorInternshipById error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch internship.' });
  }
};

const verifyMentorInternship = async (req, res) => {
  try {
    const { action, remarks } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Action must be approve or reject.' });
    }
    if (action === 'reject' && (!remarks || !remarks.trim())) {
      return res.status(400).json({ success: false, message: 'Remarks are required when rejecting.' });
    }

    const [rows] = await pool.execute(
      `SELECT i.*, u.id AS studentId, u.name AS studentName, u.email AS studentEmail
       FROM internships i
       JOIN users u ON u.id = i.studentId
       WHERE i.id = ? AND u.mentorId = ? LIMIT 1`,
      [req.params.id, req.user.id]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Internship not found or access denied.' });
    }

    const internship = rows[0];
    if (!['pending', 'mentor_rejected'].includes(internship.status)) {
      return res.status(400).json({ success: false, message: 'Internship is not in mentor review stage.' });
    }

    const approved = action === 'approve';
    const nextStatus = approved ? 'mentor_approved' : 'mentor_rejected';

    await pool.execute(
      `UPDATE internships
       SET status = ?, mentorVerifiedAt = NOW(), mentorVerifiedBy = ?, mentorRemarks = ?,
           adminVerifiedAt = NULL, adminVerifiedBy = NULL, adminRemarks = NULL
       WHERE id = ?`,
      [nextStatus, req.user.id, remarks || null, internship.id]
    );

    await addTimeline(
      internship.id,
      req.user.id,
      'mentor',
      approved ? 'mentor_approved' : 'mentor_rejected',
      remarks || null
    );

    if (approved) {
      await createNotification(
        internship.studentId,
        'Offer Letter Approved by Mentor',
        'Your internship was approved by your mentor and is now awaiting coordinator approval.',
        'success'
      );
      sendEmail(
        internship.studentEmail,
        emailTemplates.internshipMentorApproved(internship.studentName)
      );
    } else {
      await createNotification(
        internship.studentId,
        'Action Needed: Mentor Rejected Offer Letter',
        remarks || 'Your internship submission needs corrections before resubmission.',
        'warning'
      );
      sendEmail(
        internship.studentEmail,
        emailTemplates.internshipMentorRejected(internship.studentName, remarks)
      );
    }

    return res.status(200).json({ success: true, message: `Internship ${approved ? 'approved' : 'rejected'} successfully.` });
  } catch (error) {
    console.error('verifyMentorInternship error:', error);
    return res.status(500).json({ success: false, message: 'Failed to verify internship.' });
  }
};

const getAdminInternships = async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = `
      SELECT i.*, u.name AS studentName, u.universityId, u.department,
             m.name as mentorName
      FROM internships i
      JOIN users u ON u.id = i.studentId
      LEFT JOIN users m ON m.id = u.mentorId
      WHERE 1 = 1
    `;
    const params = [];

    if (status) {
      query += ' AND i.status = ?';
      params.push(status);
    }
    if (search) {
      query += ' AND (u.name LIKE ? OR u.universityId LIKE ? OR i.companyName LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY i.updatedAt DESC';
    const [rows] = await pool.execute(query, params);

    return res.status(200).json({ success: true, internships: rows.map(mapInternshipModel) });
  } catch (error) {
    console.error('getAdminInternships error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch internships.' });
  }
};

const getAdminInternshipById = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT i.*, u.name AS studentName, u.universityId, u.department, u.email AS studentEmail,
              m.name AS mentorVerifiedByName, a.name AS adminVerifiedByName,
              am.name AS assignedMentorName
       FROM internships i
       JOIN users u ON u.id = i.studentId
       LEFT JOIN users m ON m.id = i.mentorVerifiedBy
       LEFT JOIN users a ON a.id = i.adminVerifiedBy
       LEFT JOIN users am ON am.id = u.mentorId
       WHERE i.id = ? LIMIT 1`,
      [req.params.id]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Internship not found.' });
    }

    const internship = mapInternshipModel(rows[0]);

    const [timeline] = await pool.execute(
      `SELECT t.*, u.name as actorName
       FROM internship_timeline t
       JOIN users u ON u.id = t.actorId
       WHERE t.internshipId = ?
       ORDER BY t.createdAt ASC`,
      [internship.id]
    );

    const [logs] = await pool.execute(
      `SELECT id, weekNumber, title, status, createdAt
       FROM weekly_logs
       WHERE internshipId = ?
       ORDER BY weekNumber ASC`,
      [internship.id]
    );

    return res.status(200).json({ success: true, internship, timeline, logs });
  } catch (error) {
    console.error('getAdminInternshipById error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch internship.' });
  }
};

const verifyAdminInternship = async (req, res) => {
  try {
    const { action, remarks } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Action must be approve or reject.' });
    }
    if (action === 'reject' && (!remarks || !remarks.trim())) {
      return res.status(400).json({ success: false, message: 'Remarks are required when rejecting.' });
    }

    const [rows] = await pool.execute(
      `SELECT i.*, u.id AS studentId, u.name AS studentName, u.email AS studentEmail
       FROM internships i
       JOIN users u ON u.id = i.studentId
       WHERE i.id = ? LIMIT 1`,
      [req.params.id]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Internship not found.' });
    }

    const internship = rows[0];
    const approved = action === 'approve';
    const nextStatus = approved ? 'admin_approved' : 'admin_rejected';

    await pool.execute(
      `UPDATE internships
       SET status = ?, adminVerifiedAt = NOW(), adminVerifiedBy = ?, adminRemarks = ?
       WHERE id = ?`,
      [nextStatus, req.user.id, remarks || null, internship.id]
    );

    await addTimeline(
      internship.id,
      req.user.id,
      'admin',
      approved ? 'admin_approved' : 'admin_rejected',
      remarks || null
    );

    if (approved) {
      await createNotification(
        internship.studentId,
        'Internship Verified',
        'Your internship is fully verified. You can now submit weekly logs.',
        'success'
      );
      sendEmail(
        internship.studentEmail,
        emailTemplates.internshipAdminApproved(internship.studentName)
      );
    } else {
      await createNotification(
        internship.studentId,
        'Internship Rejected by Coordinator',
        remarks || 'Please review feedback and resubmit your internship details.',
        'error'
      );
      sendEmail(
        internship.studentEmail,
        emailTemplates.internshipAdminRejected(internship.studentName, remarks)
      );
    }

    return res.status(200).json({ success: true, message: `Internship ${approved ? 'approved' : 'rejected'} by admin.` });
  } catch (error) {
    console.error('verifyAdminInternship error:', error);
    return res.status(500).json({ success: false, message: 'Failed to verify internship.' });
  }
};

const getAdminInternshipStats = async (req, res) => {
  try {
    const [[total]] = await pool.execute('SELECT COUNT(*) as count FROM internships');
    const [[pendingMentor]] = await pool.execute(
      "SELECT COUNT(*) as count FROM internships WHERE status = 'pending'"
    );
    const [[pendingAdmin]] = await pool.execute(
      "SELECT COUNT(*) as count FROM internships WHERE status = 'mentor_approved'"
    );
    const [[approvedThisMonth]] = await pool.execute(
      `SELECT COUNT(*) as count
       FROM internships
       WHERE status = 'admin_approved'
       AND MONTH(adminVerifiedAt) = MONTH(CURRENT_DATE())
       AND YEAR(adminVerifiedAt) = YEAR(CURRENT_DATE())`
    );
    const [[rejected]] = await pool.execute(
      "SELECT COUNT(*) as count FROM internships WHERE status IN ('mentor_rejected', 'admin_rejected')"
    );
    const [[companies]] = await pool.execute(
      'SELECT COUNT(DISTINCT companyName) as count FROM internships'
    );
    const [sectorRows] = await pool.execute(
      `SELECT companySector, COUNT(*) as count
       FROM internships
       WHERE companySector IS NOT NULL AND companySector != ''
       GROUP BY companySector
       ORDER BY count DESC
       LIMIT 1`
    );

    return res.status(200).json({
      success: true,
      stats: {
        totalRegistered: total.count,
        pendingMentorReview: pendingMentor.count,
        pendingAdminReview: pendingAdmin.count,
        approvedThisMonth: approvedThisMonth.count,
        rejectedCount: rejected.count,
        companiesRepresented: companies.count,
        mostCommonSector: sectorRows[0]?.companySector || null,
      },
    });
  } catch (error) {
    console.error('getAdminInternshipStats error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch internship analytics.' });
  }
};

const getOfferLetterFile = async (req, res) => {
  try {
    const filename = path.basename(req.params.filename);

    let query = 'SELECT i.id FROM internships i WHERE i.offerLetterFile = ?';
    const params = [filename];

    if (req.user.role === 'student') {
      query += ' AND i.studentId = ?';
      params.push(req.user.id);
    }

    if (req.user.role === 'mentor') {
      query += ' AND EXISTS (SELECT 1 FROM users s WHERE s.id = i.studentId AND s.mentorId = ?)';
      params.push(req.user.id);
    }

    const [rows] = await pool.execute(query, params);
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Offer letter not found or access denied.' });
    }

    const filePath = path.join(__dirname, '../uploads/offer-letters', filename);
    return res.sendFile(filePath);
  } catch (error) {
    console.error('getOfferLetterFile error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch offer letter.' });
  }
};

module.exports = {
  submitInternship,
  getOwnInternship,
  updateOwnInternship,
  getMentorInternships,
  getMentorInternshipById,
  verifyMentorInternship,
  getAdminInternships,
  getAdminInternshipById,
  verifyAdminInternship,
  getAdminInternshipStats,
  getOfferLetterFile,
};
