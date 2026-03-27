const PDFDocument = require('pdfkit');
const { pool } = require('../config/db');

const getExpectedWeeks = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffDays = Math.max(1, Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);
  return Math.max(1, Math.ceil(diffDays / 7));
};

const toGrade = (total) => {
  if (total >= 90) return 'A';
  if (total >= 80) return 'B';
  if (total >= 70) return 'C';
  if (total >= 60) return 'D';
  return 'F';
};

const getStudentEvaluation = async (req, res) => {
  try {
    const mentorId = req.user.id;
    const { id: studentId } = req.params;

    const [studentRows] = await pool.execute(
      `SELECT u.id, u.name, u.email, u.universityId, u.department, i.id as internshipId, i.startDate, i.endDate
       FROM users u
       LEFT JOIN internships i ON i.studentId = u.id
       WHERE u.id = ? AND u.mentorId = ? AND u.role = 'student'`,
      [studentId, mentorId]
    );

    if (!studentRows.length) {
      return res.status(404).json({ success: false, message: 'Student not found or access denied.' });
    }

    const student = studentRows[0];

    const [logsRows] = await pool.execute(
      'SELECT id, weekNumber, status, marks FROM weekly_logs WHERE studentId = ? ORDER BY weekNumber ASC',
      [studentId]
    );

    const expectedWeeks = student.startDate && student.endDate ? getExpectedWeeks(student.startDate, student.endDate) : 12;
    const attendancePercent = Math.round((logsRows.length / expectedWeeks) * 100);

    const [evaluationRows] = await pool.execute(
      'SELECT * FROM student_evaluations WHERE studentId = ? LIMIT 1',
      [studentId]
    );

    return res.status(200).json({
      success: true,
      student,
      logs: logsRows,
      expectedWeeks,
      attendancePercent,
      evaluation: evaluationRows[0] || null,
    });
  } catch (error) {
    console.error('getStudentEvaluation error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch evaluation data.' });
  }
};

const upsertStudentEvaluation = async (req, res) => {
  try {
    const mentorId = req.user.id;
    const { id: studentId } = req.params;
    const {
      internalMarks,
      externalMarks,
      technicalSkills,
      communication,
      punctuality,
      problemSolving,
      overallRecommendation,
      mentorOverallFeedback,
    } = req.body;

    const parsed = {
      internalMarks: Number(internalMarks),
      externalMarks: Number(externalMarks),
      technicalSkills: Number(technicalSkills),
      communication: Number(communication),
      punctuality: Number(punctuality),
      problemSolving: Number(problemSolving),
    };

    if (parsed.internalMarks < 0 || parsed.internalMarks > 60) {
      return res.status(400).json({ success: false, message: 'Internal marks must be between 0 and 60.' });
    }
    if (parsed.externalMarks < 0 || parsed.externalMarks > 40) {
      return res.status(400).json({ success: false, message: 'External marks must be between 0 and 40.' });
    }

    for (const field of ['technicalSkills', 'communication', 'punctuality', 'problemSolving']) {
      if (parsed[field] < 1 || parsed[field] > 10) {
        return res.status(400).json({ success: false, message: `${field} must be between 1 and 10.` });
      }
    }

    const [studentRows] = await pool.execute(
      `SELECT u.id, u.name, u.mentorId, i.id as internshipId, i.startDate, i.endDate
       FROM users u
       LEFT JOIN internships i ON i.studentId = u.id
       WHERE u.id = ? AND u.mentorId = ? AND u.role = 'student'`,
      [studentId, mentorId]
    );

    if (!studentRows.length) {
      return res.status(404).json({ success: false, message: 'Student not found or access denied.' });
    }

    const student = studentRows[0];
    if (!student.internshipId) {
      return res.status(400).json({ success: false, message: 'Internship details missing for this student.' });
    }

    const expectedWeeks = getExpectedWeeks(student.startDate, student.endDate);
    const [logsRows] = await pool.execute(
      'SELECT id, status FROM weekly_logs WHERE studentId = ? ORDER BY weekNumber ASC',
      [studentId]
    );

    const attendancePercent = Math.round((logsRows.length / expectedWeeks) * 100);
    const totalMarks = parsed.internalMarks + parsed.externalMarks;
    const grade = toGrade(totalMarks);

    await pool.execute(
      `INSERT INTO student_evaluations (
        studentId, internshipId, mentorId,
        technicalSkills, communication, punctuality, problemSolving,
        internalMarks, externalMarks, totalMarks, grade,
        attendancePercent, overallRecommendation, mentorOverallFeedback, finalizedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        internshipId = VALUES(internshipId),
        mentorId = VALUES(mentorId),
        technicalSkills = VALUES(technicalSkills),
        communication = VALUES(communication),
        punctuality = VALUES(punctuality),
        problemSolving = VALUES(problemSolving),
        internalMarks = VALUES(internalMarks),
        externalMarks = VALUES(externalMarks),
        totalMarks = VALUES(totalMarks),
        grade = VALUES(grade),
        attendancePercent = VALUES(attendancePercent),
        overallRecommendation = VALUES(overallRecommendation),
        mentorOverallFeedback = VALUES(mentorOverallFeedback),
        finalizedAt = NOW()`,
      [
        studentId,
        student.internshipId,
        mentorId,
        parsed.technicalSkills,
        parsed.communication,
        parsed.punctuality,
        parsed.problemSolving,
        parsed.internalMarks,
        parsed.externalMarks,
        totalMarks,
        grade,
        attendancePercent,
        overallRecommendation || null,
        mentorOverallFeedback || null,
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Final evaluation saved successfully.',
      evaluation: { totalMarks, grade, attendancePercent },
    });
  } catch (error) {
    console.error('upsertStudentEvaluation error:', error);
    return res.status(500).json({ success: false, message: 'Failed to save evaluation.' });
  }
};

const exportEvaluationsCsv = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT u.universityId, u.name, u.email, u.department,
              i.companyName, i.internshipRole,
              ev.internalMarks, ev.externalMarks,
              COALESCE(ev.totalMarks, 0) AS sortTotalMarks, ev.totalMarks, ev.grade,
              ev.attendancePercent, ev.technicalSkills, ev.communication,
              ev.punctuality, ev.problemSolving, ev.overallRecommendation,
              ev.mentorOverallFeedback, ev.finalizedAt
       FROM internships i
       JOIN users u ON u.id = i.studentId AND u.role = 'student'
       LEFT JOIN student_evaluations ev
         ON ev.studentId = i.studentId AND ev.internshipId = i.id
       WHERE i.status = 'admin_approved'
       ORDER BY sortTotalMarks DESC, u.name ASC`
    );

    const header = [
      'University ID', 'Student Name', 'Email', 'Department',
      'Company', 'Role',
      'Internal Marks (60)', 'External Marks (40)', 'Total Marks', 'Grade',
      'Attendance %', 'Technical Skills', 'Communication', 'Punctuality', 'Problem Solving',
      'Overall Recommendation', 'Mentor Feedback', 'Finalized At',
    ];

    const escapeCsv = (value) => {
      const text = value === null || value === undefined ? '' : String(value);
      return `"${text.replace(/"/g, '""')}"`;
    };

    const lines = [header.map(escapeCsv).join(',')];
    rows.forEach((r) => {
      lines.push([
        r.universityId,
        r.name,
        r.email,
        r.department,
        r.companyName,
        r.internshipRole,
        r.internalMarks,
        r.externalMarks,
        r.totalMarks,
        r.grade,
        r.attendancePercent,
        r.technicalSkills,
        r.communication,
        r.punctuality,
        r.problemSolving,
        r.overallRecommendation,
        r.mentorOverallFeedback,
        r.finalizedAt,
      ].map(escapeCsv).join(','));
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="interntrack-final-evaluation-${Date.now()}.csv"`);
    return res.status(200).send(lines.join('\n'));
  } catch (error) {
    console.error('exportEvaluationsCsv error:', error);
    return res.status(500).json({ success: false, message: 'Failed to export marksheet CSV.' });
  }
};

const downloadStudentPerformanceReport = async (req, res) => {
  try {
    const { studentId } = req.params;

    const [profileRows] = await pool.execute(
      `SELECT u.id, u.name, u.email, u.universityId, u.department,
              m.name as mentorName,
              i.id as internshipId, i.companyName, i.companyWebsite, i.companyCity, i.companyState,
              i.companyCountry, i.companyType, i.companySector, i.internshipRole, i.internshipProject,
              i.internshipMode, i.startDate, i.endDate
       FROM users u
       LEFT JOIN users m ON m.id = u.mentorId
       LEFT JOIN internships i ON i.studentId = u.id
       WHERE u.id = ? AND u.role = 'student' LIMIT 1`,
      [studentId]
    );

    if (!profileRows.length) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const profile = profileRows[0];

    const [logs] = await pool.execute(
      `SELECT weekNumber, title, status, marks, description, createdAt
       FROM weekly_logs
       WHERE studentId = ?
       ORDER BY weekNumber ASC`,
      [studentId]
    );

    const [evaluationRows] = await pool.execute(
      `SELECT ev.*, mentor.name AS evaluatorName
       FROM student_evaluations ev
       LEFT JOIN users mentor ON mentor.id = ev.mentorId
       WHERE ev.studentId = ?
       LIMIT 1`,
      [studentId]
    );

    const evaluation = evaluationRows[0] || null;
    const expectedWeeks = profile.startDate && profile.endDate ? getExpectedWeeks(profile.startDate, profile.endDate) : 12;
    const attendancePercent = evaluation?.attendancePercent ?? Math.round((logs.length / expectedWeeks) * 100);

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const filename = `${(profile.name || 'student').replace(/\s+/g, '_')}-performance-report.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    doc.pipe(res);

    doc.fontSize(18).text('InternTrack - Student Performance Report', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#6b7280').text(`Generated on ${new Date().toLocaleString()}`, { align: 'center' });
    doc.fillColor('black').moveDown(1.5);

    doc.fontSize(13).text('1. Student Profile', { underline: true });
    doc.fontSize(10)
      .text(`Name: ${profile.name}`)
      .text(`University ID: ${profile.universityId || '-'}`)
      .text(`Email: ${profile.email || '-'}`)
      .text(`Department: ${profile.department || '-'}`)
      .text(`Mentor: ${profile.mentorName || '-'}`);

    doc.moveDown(1);
    doc.fontSize(13).text('2. Company & Internship Details', { underline: true });
    doc.fontSize(10)
      .text(`Company: ${profile.companyName || '-'}`)
      .text(`Website: ${profile.companyWebsite || '-'}`)
      .text(`Location: ${[profile.companyCity, profile.companyState, profile.companyCountry].filter(Boolean).join(', ') || '-'}`)
      .text(`Type / Sector: ${profile.companyType || '-'} / ${profile.companySector || '-'}`)
      .text(`Role: ${profile.internshipRole || '-'}`)
      .text(`Mode: ${profile.internshipMode || '-'}`)
      .text(`Duration: ${profile.startDate ? new Date(profile.startDate).toDateString() : '-'} to ${profile.endDate ? new Date(profile.endDate).toDateString() : '-'}`);

    doc.moveDown(1);
    doc.fontSize(13).text('3. Week-wise Log Summary', { underline: true });
    logs.forEach((log) => {
      const shortDesc = (log.description || '').slice(0, 95).replace(/\s+/g, ' ');
      doc
        .fontSize(10)
        .text(`Week ${log.weekNumber}: ${log.title || 'Untitled'} | Status: ${log.status} | Marks: ${log.marks ?? '-'}`)
        .fillColor('#6b7280')
        .text(`Summary: ${shortDesc}${log.description && log.description.length > 95 ? '...' : ''}`)
        .fillColor('black');
    });

    doc.moveDown(1);
    doc.fontSize(13).text('4. Marks Graph (Week-wise)', { underline: true });

    const chartX = 50;
    const chartY = doc.y + 10;
    const chartW = 500;
    const chartH = 120;

    doc.rect(chartX, chartY, chartW, chartH).stroke('#d1d5db');

    const graphLogs = logs.slice(0, 12);
    const barWidth = graphLogs.length ? Math.max(8, Math.floor((chartW - 20) / graphLogs.length) - 4) : 12;
    graphLogs.forEach((log, i) => {
      const marks = Math.max(0, Math.min(100, Number(log.marks || 0)));
      const h = Math.round((marks / 100) * (chartH - 20));
      const x = chartX + 10 + i * (barWidth + 4);
      const y = chartY + chartH - 10 - h;
      doc.rect(x, y, barWidth, h).fill('#2563eb');
      doc.fillColor('#111827').fontSize(7).text(`W${log.weekNumber}`, x, chartY + chartH - 8, { width: barWidth, align: 'center' });
    });

    doc.fillColor('black');
    doc.y = chartY + chartH + 20;

    const weeklyTotal = logs.reduce((sum, l) => sum + Number(l.marks || 0), 0);
    const weeklyAvg = logs.length ? Math.round(weeklyTotal / logs.length) : 0;

    doc.fontSize(13).text('5. Final Evaluation & Attendance', { underline: true });
    doc.fontSize(10)
      .text(`Weekly marks average: ${weeklyAvg}`)
      .text(`Internal (Mentor) Marks: ${evaluation?.internalMarks ?? '-'}/60`)
      .text(`External (Company) Marks: ${evaluation?.externalMarks ?? '-'}/40`)
      .text(`Total Marks: ${evaluation?.totalMarks ?? weeklyAvg}/100`)
      .text(`Grade: ${evaluation?.grade || toGrade(weeklyAvg)}`)
      .text(`Attendance Percentage: ${attendancePercent}%`)
      .text(`Overall Recommendation: ${evaluation?.overallRecommendation || '-'}`)
      .text(`Mentor Overall Feedback: ${evaluation?.mentorOverallFeedback || '-'}`);

    doc.end();
  } catch (error) {
    console.error('downloadStudentPerformanceReport error:', error);
    return res.status(500).json({ success: false, message: 'Failed to generate performance report.' });
  }
};

module.exports = {
  getStudentEvaluation,
  upsertStudentEvaluation,
  exportEvaluationsCsv,
  downloadStudentPerformanceReport,
};
