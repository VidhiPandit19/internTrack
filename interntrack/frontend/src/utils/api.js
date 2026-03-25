import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('interntrack_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle auth errors globally
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('interntrack_token');
      localStorage.removeItem('interntrack_user');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ── Auth ──────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  verifyOTP: (data) => api.post('/auth/verify-otp', data),
  resendOTP: (data) => api.post('/auth/resend-otp', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

// ── Student ───────────────────────────────────────
export const studentAPI = {
  getDashboard: () => api.get('/student/dashboard'),
  getInternship: () => api.get('/student/internship'),
  submitInternship: (formData) => api.post('/student/internship', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  updateInternship: (formData) => api.put('/student/internship', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getLogs: (params) => api.get('/student/logs', { params }),
  submitLog: (formData) => api.post('/student/logs', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getLog: (id) => api.get(`/student/logs/${id}`),
  updateLog: (id, formData) => api.put(`/student/logs/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getNotifications: () => api.get('/student/notifications'),
  markNotificationsRead: () => api.put('/student/notifications/read'),
};

// ── Mentor ────────────────────────────────────────
export const mentorAPI = {
  getDashboard: () => api.get('/mentor/dashboard'),
  getInternships: (params) => api.get('/mentor/internships', { params }),
  getInternship: (id) => api.get(`/mentor/internships/${id}`),
  verifyInternship: (id, data) => api.put(`/mentor/internships/${id}/verify`, data),
  getStudents: () => api.get('/mentor/students'),
  getStudentEvaluation: (studentId) => api.get(`/mentor/students/${studentId}/evaluation`),
  saveStudentEvaluation: (studentId, data) => api.put(`/mentor/students/${studentId}/evaluation`, data),
  getLogs: (params) => api.get('/mentor/logs', { params }),
  getLog: (id) => api.get(`/mentor/logs/${id}`),
  reviewLog: (id, data) => api.put(`/mentor/logs/${id}/review`, data),
  getNotifications: () => api.get('/mentor/notifications'),
  markNotificationsRead: () => api.put('/mentor/notifications/read'),
};

// ── Admin ─────────────────────────────────────────
export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getInternships: (params) => api.get('/admin/internships', { params }),
  getInternship: (id) => api.get(`/admin/internships/${id}`),
  verifyInternship: (id, data) => api.put(`/admin/internships/${id}/verify`, data),
  getInternshipStats: () => api.get('/admin/internships/stats'),
  getUsers: (params) => api.get('/admin/users', { params }),
  approveUser: (id) => api.put(`/admin/users/${id}/approve`),
  rejectUser: (id) => api.put(`/admin/users/${id}/reject`),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getMentors: () => api.get('/admin/mentors'),
  assignMentor: (studentId, mentorId) =>
    api.put(`/admin/students/${studentId}/assign-mentor`, { mentorId }),
  removeMentor: (studentId) => api.put(`/admin/students/${studentId}/remove-mentor`),
  getLogs: (params) => api.get('/admin/logs', { params }),
  exportEvaluationsCSV: () => api.get('/admin/evaluations/export-csv', { responseType: 'blob' }),
  downloadStudentReport: (studentId) => api.get(`/admin/reports/students/${studentId}/pdf`, { responseType: 'blob' }),
};

export const getOfferLetterUrl = (filename) => `${API_BASE}/files/offer-letter/${filename}`;
export const getOfferLetterBlob = (filename) =>
  api.get(`/files/offer-letter/${filename}`, { responseType: 'blob' });

export default api;
