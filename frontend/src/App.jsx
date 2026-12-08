import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/ProtectedRoute';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import AboutPage from './pages/public/AboutPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import ContactPage from './pages/public/ContactPage';
import LoginPage from './pages/public/LoginPage';
import WorkerLoginPage from './pages/public/WorkerLoginPage';
import AdminLoginPage from './pages/public/AdminLoginPage';
import RegisterPage from './pages/public/RegisterPage';

// Citizen Pages
import CitizenDashboardPage from './pages/citizen/CitizenDashboardPage';
import SubmitComplaintPage from './pages/citizen/SubmitComplaintPage';
import MyComplaintsPage from './pages/citizen/MyComplaintsPage';
import ComplaintDetailsPage from './pages/citizen/ComplaintDetailsPage';
import CitizenMessagesPage from './pages/citizen/CitizenMessagesPage';
import CitizenProfilePage from './pages/citizen/CitizenProfilePage';

// Worker Pages
import WorkerDashboardPage from './pages/worker/WorkerDashboardPage';
import AssignedTasksPage from './pages/worker/AssignedTasksPage';
import WorkerTaskDetailsPage from './pages/worker/WorkerTaskDetailsPage';
import WorkerMapPage from './pages/worker/WorkerMapPage';
import WorkerMessagesPage from './pages/worker/WorkerMessagesPage';
import WorkerHistoryPage from './pages/worker/WorkerHistoryPage';
import WorkerProfilePage from './pages/worker/WorkerProfilePage';

// Admin Pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminComplaintsPage from './pages/admin/AdminComplaintsPage';
import AdminWorkProgressPage from './pages/admin/AdminWorkProgressPage';
import AdminWorkersPage from './pages/admin/AdminWorkersPage';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage';

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/worker/login" element={<WorkerLoginPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Citizen */}
            <Route
              path="/citizen/dashboard"
              element={
                <ProtectedRoute allowedRoles={['citizen']}>
                  <CitizenDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/submit"
              element={
                <ProtectedRoute allowedRoles={['citizen']}>
                  <SubmitComplaintPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/complaints"
              element={
                <ProtectedRoute allowedRoles={['citizen']}>
                  <MyComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/complaints/:id"
              element={
                <ProtectedRoute allowedRoles={['citizen']}>
                  <ComplaintDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/messages"
              element={
                <ProtectedRoute allowedRoles={['citizen']}>
                  <CitizenMessagesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/citizen/profile"
              element={
                <ProtectedRoute allowedRoles={['citizen']}>
                  <CitizenProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Field Worker */}
            <Route
              path="/worker/dashboard"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/tasks"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <AssignedTasksPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/tasks/:id"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerTaskDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/map"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerMapPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/messages"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerMessagesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/history"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerHistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/profile"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Admin */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/complaints"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/progress"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminWorkProgressPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/workers"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminWorkersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/analytics"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminAnalyticsPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}
