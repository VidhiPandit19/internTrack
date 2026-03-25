const express = require('express');
const studentRouter = express.Router();
const mentorRouter = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const offerLetterUpload = require('../middleware/offerLetterUpload');
const internshipGuard = require('../middleware/internshipGuard');
const {
  getDashboard, getLogs, submitLog, getLog, updateLog,
  getNotifications, markNotificationsRead,
} = require('../controllers/studentController');
const {
  getDashboard: getMentorDashboard,
  getStudents, getLogs: getMentorLogs, getLog: getMentorLog,
  reviewLog, getNotifications: getMentorNotifications,
  markNotificationsRead: markMentorNotificationsRead,
} = require('../controllers/mentorController');
const {
  submitInternship,
  getOwnInternship,
  updateOwnInternship,
  getMentorInternships,
  getMentorInternshipById,
  verifyMentorInternship,
} = require('../controllers/internshipController');
const {
  getStudentEvaluation,
  upsertStudentEvaluation,
} = require('../controllers/evaluationController');

// Student Routes
studentRouter.use(authenticate, authorize('student'));
studentRouter.get('/dashboard', getDashboard);
studentRouter.get('/logs', getLogs);
studentRouter.post('/logs', internshipGuard, upload.single('file'), submitLog);
studentRouter.get('/logs/:id', getLog);
studentRouter.put('/logs/:id', upload.single('file'), updateLog);
studentRouter.get('/notifications', getNotifications);
studentRouter.put('/notifications/read', markNotificationsRead);
studentRouter.post('/internship', offerLetterUpload.single('offerLetter'), submitInternship);
studentRouter.get('/internship', getOwnInternship);
studentRouter.put('/internship', offerLetterUpload.single('offerLetter'), updateOwnInternship);

// Mentor Routes
mentorRouter.use(authenticate, authorize('mentor'));
mentorRouter.get('/dashboard', getMentorDashboard);
mentorRouter.get('/students', getStudents);
mentorRouter.get('/logs', getMentorLogs);
mentorRouter.get('/logs/:id', getMentorLog);
mentorRouter.put('/logs/:id/review', reviewLog);
mentorRouter.get('/notifications', getMentorNotifications);
mentorRouter.put('/notifications/read', markMentorNotificationsRead);
mentorRouter.get('/internships', getMentorInternships);
mentorRouter.get('/internships/:id', getMentorInternshipById);
mentorRouter.put('/internships/:id/verify', verifyMentorInternship);
mentorRouter.get('/students/:id/evaluation', getStudentEvaluation);
mentorRouter.put('/students/:id/evaluation', upsertStudentEvaluation);

module.exports = { studentRouter, mentorRouter };
