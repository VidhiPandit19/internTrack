import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Auth Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import OTPVerificationPage from './pages/OTPVerificationPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';

// Dashboard Pages
import StudentDashboard from './pages/student/Dashboard';
import StudentLogs from './pages/student/Logs';
import StudentSubmitLog from './pages/student/SubmitLog';
import StudentInternshipRegister from './pages/student/InternshipRegister';
import StudentInternshipStatus from './pages/student/InternshipStatus';

import MentorDashboard from './pages/mentor/Dashboard';
import MentorStudents from './pages/mentor/Students';
import MentorLogs from './pages/mentor/Logs';
import MentorLogDetail from './pages/mentor/LogDetail';
import MentorInternships from './pages/mentor/Internships';
import MentorInternshipDetail from './pages/mentor/InternshipDetail';
import MentorEvaluation from './pages/mentor/Evaluation';

import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/Users';
import AdminLogs from './pages/admin/Logs';
import AdminMentors from './pages/admin/Mentors';
import AdminInternships from './pages/admin/Internships';
import AdminInternshipDetail from './pages/admin/InternshipDetail';

import LoadingSpinner from './components/ui/LoadingSpinner';

// Protected Route
const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    const redirects = { admin: '/admin', mentor: '/mentor', student: '/student' };
    return <Navigate to={redirects[user.role] || '/login'} replace />;
  }
  return children;
};

// Public Route (auth pages): if already logged in, keep user in their dashboard
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullScreen />;
  if (user) {
    const redirects = { admin: '/admin', mentor: '/mentor', student: '/student' };
    return <Navigate to={redirects[user.role] || '/'} replace />;
  }
  return children;
};

// Role-based redirect after login
const RoleRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullScreen />;
  if (!user) return <Navigate to="/login" replace />;
  const routes = { admin: '/admin', mentor: '/mentor', student: '/student' };
  return <Navigate to={routes[user.role] || '/login'} replace />;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: { fontFamily: 'DM Sans, sans-serif', fontSize: '14px', borderRadius: '12px' },
            success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<RoleRedirect />} />
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
          <Route path="/verify-otp" element={<PublicRoute><OTPVerificationPage /></PublicRoute>} />
          <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
          <Route path="/reset-password" element={<PublicRoute><ResetPasswordPage /></PublicRoute>} />

          {/* Student Routes */}
          <Route path="/student" element={<ProtectedRoute roles={['student']}><StudentDashboard /></ProtectedRoute>} />
          <Route path="/student/internship/register" element={<ProtectedRoute roles={['student']}><StudentInternshipRegister /></ProtectedRoute>} />
          <Route path="/student/internship/status" element={<ProtectedRoute roles={['student']}><StudentInternshipStatus /></ProtectedRoute>} />
          <Route path="/student/logs" element={<ProtectedRoute roles={['student']}><StudentLogs /></ProtectedRoute>} />
          <Route path="/student/logs/new" element={<ProtectedRoute roles={['student']}><StudentSubmitLog /></ProtectedRoute>} />

          {/* Mentor Routes */}
          <Route path="/mentor" element={<ProtectedRoute roles={['mentor']}><MentorDashboard /></ProtectedRoute>} />
          <Route path="/mentor/students" element={<ProtectedRoute roles={['mentor']}><MentorStudents /></ProtectedRoute>} />
          <Route path="/mentor/logs" element={<ProtectedRoute roles={['mentor']}><MentorLogs /></ProtectedRoute>} />
          <Route path="/mentor/logs/:id" element={<ProtectedRoute roles={['mentor']}><MentorLogDetail /></ProtectedRoute>} />
          <Route path="/mentor/students/:studentId/evaluation" element={<ProtectedRoute roles={['mentor']}><MentorEvaluation /></ProtectedRoute>} />
          <Route path="/mentor/internships" element={<ProtectedRoute roles={['mentor']}><MentorInternships /></ProtectedRoute>} />
          <Route path="/mentor/internships/:id" element={<ProtectedRoute roles={['mentor']}><MentorInternshipDetail /></ProtectedRoute>} />

          {/* Admin Routes */}
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><AdminUsers /></ProtectedRoute>} />
          <Route path="/admin/logs" element={<ProtectedRoute roles={['admin']}><AdminLogs /></ProtectedRoute>} />
          <Route path="/admin/mentors" element={<ProtectedRoute roles={['admin']}><AdminMentors /></ProtectedRoute>} />
          <Route path="/admin/internships" element={<ProtectedRoute roles={['admin']}><AdminInternships /></ProtectedRoute>} />
          <Route path="/admin/internships/:id" element={<ProtectedRoute roles={['admin']}><AdminInternshipDetail /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
