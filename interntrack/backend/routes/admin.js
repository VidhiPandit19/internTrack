const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  getDashboard, getUsers, approveUser, rejectUser,
  getMentors, assignMentor, removeMentor, getAllLogs, deleteUser,
} = require('../controllers/adminController');
const {
  getAdminInternships,
  getAdminInternshipById,
  verifyAdminInternship,
  getAdminInternshipStats,
} = require('../controllers/internshipController');
const {
  exportEvaluationsCsv,
  downloadStudentPerformanceReport,
} = require('../controllers/evaluationController');

router.use(authenticate, authorize('admin'));

router.get('/dashboard', getDashboard);
router.get('/users', getUsers);
router.put('/users/:id/approve', approveUser);
router.put('/users/:id/reject', rejectUser);
router.delete('/users/:id', deleteUser);
router.get('/mentors', getMentors);
router.put('/students/:id/assign-mentor', assignMentor);
router.put('/students/:id/remove-mentor', removeMentor);
router.get('/logs', getAllLogs);
router.get('/internships/stats', getAdminInternshipStats);
router.get('/internships', getAdminInternships);
router.get('/internships/:id', getAdminInternshipById);
router.put('/internships/:id/verify', verifyAdminInternship);
router.get('/evaluations/export-csv', exportEvaluationsCsv);
router.get('/reports/students/:studentId/pdf', downloadStudentPerformanceReport);

module.exports = router;
