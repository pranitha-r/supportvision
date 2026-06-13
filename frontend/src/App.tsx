import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';
import { FullPageLoader } from './components/Spinner';
import LoginPage from './pages/LoginPage';
import AgentDashboard from './pages/AgentDashboard';
import CustomerJoinPage from './pages/CustomerJoinPage';
import VideoRoomPage from './pages/VideoRoomPage';
import SessionHistoryPage from './pages/SessionHistoryPage';
import RecordingLibraryPage from './pages/RecordingLibraryPage';
import AdminDashboard from './pages/AdminDashboard';

/** Sends a freshly-authenticated user to their role's home page. */
function RoleHome() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'customer') return <Navigate to="/join" replace />;
  return <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Customer invite deep-link (token in URL) */}
      <Route
        path="/join/:token"
        element={
          <ProtectedRoute roles={['customer', 'admin', 'agent']}>
            <DashboardLayout>
              <CustomerJoinPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/join"
        element={
          <ProtectedRoute roles={['customer', 'admin', 'agent']}>
            <DashboardLayout>
              <CustomerJoinPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute roles={['agent', 'admin']}>
            <DashboardLayout>
              <AgentDashboard />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/history"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <SessionHistoryPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/recordings"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RecordingLibraryPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute roles={['admin']}>
            <DashboardLayout>
              <AdminDashboard />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      {/* Video call room is full-screen (no dashboard chrome) */}
      <Route
        path="/room/:sessionId"
        element={
          <ProtectedRoute>
            <VideoRoomPage />
          </ProtectedRoute>
        }
      />

      <Route path="/" element={<RoleHome />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
