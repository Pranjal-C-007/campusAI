import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';

// Layout
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './routes/ProtectedRoute';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import LostFoundPage from './pages/student/LostFoundPage';
import NoticesPage from './pages/student/NoticesPage';
import NoticeDetailPage from './pages/student/NoticeDetailPage';
import EventsPage from './pages/student/EventsPage';
import AIAssistantPage from './pages/student/AIAssistantPage';
import AISummariesPage from './pages/student/AISummariesPage';
import ClassroomsPage from './pages/student/ClassroomsPage';
import NavigationPage from './pages/student/NavigationPage';
import TeamBuilderPage from './pages/student/TeamBuilderPage';
import BusesPage from './pages/student/BusesPage';
import StudySpotsPage from './pages/student/StudySpotsPage';
import SOSPage from './pages/student/SOSPage';
import ProfilePage from './pages/student/ProfilePage';
import SmartMaintenancePage from './pages/maintenance/SmartMaintenancePage';

// Faculty Pages
import FacultyDashboard from './pages/faculty/FacultyDashboard';
import CreateNoticePage from './pages/faculty/CreateNoticePage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsersPage from './pages/admin/AdminUsersPage';

const RootRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
  if (user.role === 'FACULTY') return <Navigate to="/faculty/dashboard" replace />;
  if (user.role === 'TECHNICIAN') return <Navigate to="/student/maintenance" replace />;
  return <Navigate to="/student/dashboard" replace />;
};

function App() {
  return (
    <Routes>
      {/* Root Entry */}
      <Route path="/" element={<RootRedirect />} />

      {/* Public Authentication Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Student Routes */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['STUDENT', 'FACULTY', 'ADMIN', 'TECHNICIAN']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="lost-found" element={<LostFoundPage />} />
        <Route path="notices" element={<NoticesPage />} />
        <Route path="notices/:noticeId" element={<NoticeDetailPage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="assistant" element={<AIAssistantPage />} />
        <Route path="summaries" element={<AISummariesPage />} />
        <Route path="rooms" element={<ClassroomsPage />} />
        <Route path="navigation" element={<NavigationPage />} />
        <Route path="team-builder" element={<TeamBuilderPage />} />
        <Route path="buses" element={<BusesPage />} />
        <Route path="study-spots" element={<StudySpotsPage />} />
        <Route path="sos" element={<SOSPage />} />
        <Route path="maintenance" element={<SmartMaintenancePage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      {/* Faculty Routes */}
      <Route
        path="/faculty"
        element={
          <ProtectedRoute allowedRoles={['FACULTY', 'ADMIN']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<FacultyDashboard />} />
        <Route path="notices" element={<NoticesPage />} />
        <Route path="notices/:noticeId" element={<NoticeDetailPage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="assistant" element={<AIAssistantPage />} />
        <Route path="summaries" element={<AISummariesPage />} />
        <Route path="notices/create" element={<CreateNoticePage />} />
        <Route path="rooms" element={<ClassroomsPage />} />
      </Route>

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="analytics" element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="rooms" element={<ClassroomsPage />} />
        <Route path="notices" element={<NoticesPage />} />
        <Route path="notices/:noticeId" element={<NoticeDetailPage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="assistant" element={<AIAssistantPage />} />
        <Route path="summaries" element={<AISummariesPage />} />
        <Route path="lost-found" element={<LostFoundPage />} />
        <Route path="buses" element={<BusesPage />} />
        <Route path="study-spots" element={<StudySpotsPage />} />
        <Route path="emergency" element={<SOSPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
