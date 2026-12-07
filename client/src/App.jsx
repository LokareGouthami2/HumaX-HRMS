import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import AppLayout from './layouts/AppLayout';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import EmployeesPage from './pages/EmployeesPage';
import EmployeeProfilePage from './pages/EmployeeProfilePage';
import OrgChartPage from './pages/OrgChartPage';
import AttendancePage from './pages/AttendancePage';
import LeavePage from './pages/LeavePage';
import RecruitmentPage from './pages/RecruitmentPage';
import OnboardingPage from './pages/OnboardingPage';
import PayrollPage from './pages/PayrollPage';
import PerformancePage from './pages/PerformancePage';
import AssetsPage from './pages/AssetsPage';
import HelpdeskPage from './pages/HelpdeskPage';
import AnnouncementsPage from './pages/AnnouncementsPage';
import CalendarPage from './pages/CalendarPage';
import OffboardingPage from './pages/OffboardingPage';
import CopilotPage from './pages/CopilotPage';
import SettingsPage from './pages/SettingsPage';

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-secondary)' }}>Loading HumaX workspace...</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/copilot" element={<CopilotPage />} />
                <Route path="/employees" element={<EmployeesPage />} />
                <Route path="/employees/:id" element={<EmployeeProfilePage />} />
                <Route path="/org-chart" element={<OrgChartPage />} />
                <Route path="/attendance" element={<AttendancePage />} />
                <Route path="/leave" element={<LeavePage />} />
                <Route path="/recruitment" element={<ProtectedRoute roles={['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER']}><RecruitmentPage /></ProtectedRoute>} />
                <Route path="/onboarding" element={<OnboardingPage />} />
                <Route path="/payroll" element={<PayrollPage />} />
                <Route path="/performance" element={<PerformancePage />} />
                <Route path="/assets" element={<AssetsPage />} />
                <Route path="/helpdesk" element={<HelpdeskPage />} />
                <Route path="/announcements" element={<AnnouncementsPage />} />
                <Route path="/calendar" element={<CalendarPage />} />
                <Route path="/offboarding" element={<OffboardingPage />} />
                <Route path="/settings" element={<ProtectedRoute roles={['SUPER_ADMIN', 'HR_MANAGER']}><SettingsPage /></ProtectedRoute>} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
