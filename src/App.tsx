import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/ui/AppShell';
import { LanguageProvider } from './context/LanguageContext';
import { QualityProvider, useQuality } from './context/QualityContext';
import { AdminAbstractReviewPage } from './pages/AdminAbstractReviewPage';
import { AdminAppointmentsPage } from './pages/AdminAppointmentsPage';
import { AdminContestVenueFormPage } from './pages/AdminContestVenueFormPage';
import { AdminContestVenuesPage } from './pages/AdminContestVenuesPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminDocumentReviewDetailPage } from './pages/AdminDocumentReviewDetailPage';
import { AdminDocumentReviewPage } from './pages/AdminDocumentReviewPage';
import { AdminExportPage } from './pages/AdminExportPage';
import { AdminFullReviewPage } from './pages/AdminFullReviewPage';
import { AdminHistoryPage } from './pages/AdminHistoryPage';
import { AdminHomePage } from './pages/AdminHomePage';
import { AdminProjectDetailPage } from './pages/AdminProjectDetailPage';
import { AdminProjectsPage } from './pages/AdminProjectsPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AdminWorkingTeamPage } from './pages/AdminWorkingTeamPage';
import { JudgeAbstractDetailPage } from './pages/JudgeAbstractDetailPage';
import { JudgeAbstractListPage } from './pages/JudgeAbstractListPage';
import { JudgeAssignedTasksPage } from './pages/JudgeAssignedTasksPage';
import { JudgeDashboardPage } from './pages/JudgeDashboardPage';
import { JudgeFullListPage } from './pages/JudgeFullListPage';
import { JudgeFullReviewPage } from './pages/JudgeFullReviewPage';
import { JudgeHistoryPage } from './pages/JudgeHistoryPage';
import { JudgeProjectDetailPage } from './pages/JudgeProjectDetailPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { PublicProjectDetailPage } from './pages/PublicProjectDetailPage';
import { UserContestStatusPage } from './pages/UserContestStatusPage';
import { UserContestSubmitPage } from './pages/UserContestSubmitPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { UserEditAbstractPage } from './pages/UserEditAbstractPage';
import { UserFinalSubmissionPage } from './pages/UserFinalSubmissionPage';
import { UserFullSubmissionPage } from './pages/UserFullSubmissionPage';
import { UserHistoryPage } from './pages/UserHistoryPage';
import { UserProjectDetailPage } from './pages/UserProjectDetailPage';
import { UserProjectHistoryDetailPage } from './pages/UserProjectHistoryDetailPage';
import { UserProjectsPage } from './pages/UserProjectsPage';
import { UserSchedulePage } from './pages/UserSchedulePage';
import { UserSubmitAbstractPage } from './pages/UserSubmitAbstractPage';
import type { UserRole } from './types/quality';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function getDefaultDashboard(role: UserRole): string {
  if (role === 'admin') return '/admin/home';
  if (role === 'judge') return '/judge/dashboard';
  return '/user/dashboard';
}

function AuthenticatedRoute({ children }: { children: ReactNode }) {
  const { currentUser } = useQuality();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return <AppShell>{children}</AppShell>;
}

function RoleRoute({
  allowedRole,
  bare = false,
  children,
}: {
  allowedRole: UserRole;
  bare?: boolean;
  children: ReactNode;
}) {
  const { currentUser } = useQuality();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (currentUser.role !== allowedRole) {
    return <Navigate to={getDefaultDashboard(currentUser.role)} replace />;
  }

  return bare ? <>{children}</> : <AppShell>{children}</AppShell>;
}

export default function App() {
  return (
    <LanguageProvider>
      <QualityProvider>
        <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Public Routes (All unified into single-page LandingPage) */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<Navigate to="/#dashboard" replace />} />
          <Route path="/projects/:id" element={<PublicProjectDetailPage />} />
          <Route path="/status" element={<Navigate to="/#status" replace />} />
          <Route path="/repository" element={<Navigate to="/#repository" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/profile"
            element={
              <AuthenticatedRoute>
                <ProfilePage />
              </AuthenticatedRoute>
            }
          />

          {/* USER Routes */}
          <Route
            path="/user/dashboard"
            element={
              <RoleRoute allowedRole="user">
                <UserDashboardPage />
              </RoleRoute>
            }
          />
          <Route
            path="/user/projects"
            element={
              <RoleRoute allowedRole="user">
                <UserProjectsPage />
              </RoleRoute>
            }
          />
          <Route
            path="/user/submit"
            element={
              <RoleRoute allowedRole="user">
                <UserSubmitAbstractPage />
              </RoleRoute>
            }
          />
          <Route
            path="/user/contest"
            element={
              <RoleRoute allowedRole="user">
                <UserContestSubmitPage />
              </RoleRoute>
            }
          />
          <Route
            path="/user/contest/status"
            element={
              <RoleRoute allowedRole="user">
                <UserContestStatusPage />
              </RoleRoute>
            }
          />
          <Route
            path="/user/history"
            element={
              <RoleRoute allowedRole="user">
                <UserHistoryPage />
              </RoleRoute>
            }
          />
          <Route
            path="/user/history/:id"
            element={
              <RoleRoute allowedRole="user">
                <UserProjectHistoryDetailPage />
              </RoleRoute>
            }
          />
          <Route
            path="/user/projects/:id"
            element={
              <RoleRoute allowedRole="user">
                <UserProjectDetailPage />
              </RoleRoute>
            }
          />
          <Route
            path="/user/projects/:id/edit"
            element={
              <RoleRoute allowedRole="user">
                <UserEditAbstractPage />
              </RoleRoute>
            }
          />
          <Route
            path="/user/projects/:id/full-submission"
            element={
              <RoleRoute allowedRole="user">
                <UserFullSubmissionPage />
              </RoleRoute>
            }
          />
          <Route
            path="/user/projects/:id/final-submission"
            element={
              <RoleRoute allowedRole="user">
                <UserFinalSubmissionPage />
              </RoleRoute>
            }
          />
          <Route
            path="/user/projects/:id/schedule"
            element={
              <RoleRoute allowedRole="user">
                <UserSchedulePage />
              </RoleRoute>
            }
          />
          <Route
            path="/user/projects/:id/contest"
            element={
              <RoleRoute allowedRole="user">
                <UserContestSubmitPage />
              </RoleRoute>
            }
          />

          {/* ADMIN Routes */}
          <Route
            path="/admin/home"
            element={
              <RoleRoute allowedRole="admin">
                <AdminHomePage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <RoleRoute allowedRole="admin">
                <AdminDashboardPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/projects"
            element={
              <RoleRoute allowedRole="admin">
                <AdminProjectsPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/projects/:id"
            element={
              <RoleRoute allowedRole="admin">
                <AdminProjectDetailPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/document-review"
            element={
              <RoleRoute allowedRole="admin">
                <AdminDocumentReviewPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/document-review/:id"
            element={
              <RoleRoute allowedRole="admin">
                <AdminDocumentReviewDetailPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/contests"
            element={
              <RoleRoute allowedRole="admin">
                <AdminContestVenuesPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/contests/new"
            element={
              <RoleRoute allowedRole="admin">
                <AdminContestVenueFormPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/contests/:id/edit"
            element={
              <RoleRoute allowedRole="admin">
                <AdminContestVenueFormPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/working-team"
            element={
              <RoleRoute allowedRole="admin">
                <AdminWorkingTeamPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/history"
            element={
              <RoleRoute allowedRole="admin">
                <AdminHistoryPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <RoleRoute allowedRole="admin">
                <AdminSettingsPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/abstract-review"
            element={
              <RoleRoute allowedRole="admin">
                <AdminAbstractReviewPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/full-review"
            element={
              <RoleRoute allowedRole="admin">
                <AdminFullReviewPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <RoleRoute allowedRole="admin">
                <AdminUsersPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/judges"
            element={<Navigate to="/admin/users" replace />}
          />
          <Route
            path="/admin/appointments"
            element={<Navigate to="/admin/projects" replace />}
          />
          <Route
            path="/admin/export"
            element={
              <RoleRoute allowedRole="admin">
                <AdminExportPage />
              </RoleRoute>
            }
          />

          {/* JUDGE Routes */}
          <Route
            path="/judge/dashboard"
            element={
              <RoleRoute allowedRole="judge">
                <JudgeDashboardPage />
              </RoleRoute>
            }
          />
          <Route
            path="/judge/tasks"
            element={
              <RoleRoute allowedRole="judge">
                <JudgeAssignedTasksPage />
              </RoleRoute>
            }
          />
          <Route
            path="/judge/projects/:id"
            element={
              <RoleRoute allowedRole="judge">
                <JudgeProjectDetailPage />
              </RoleRoute>
            }
          />
          <Route
            path="/judge/abstracts"
            element={
              <RoleRoute allowedRole="judge">
                <JudgeAbstractListPage />
              </RoleRoute>
            }
          />
          <Route
            path="/judge/abstracts/:id"
            element={
              <RoleRoute allowedRole="judge">
                <JudgeAbstractDetailPage />
              </RoleRoute>
            }
          />
          <Route
            path="/judge/full-reviews"
            element={
              <RoleRoute allowedRole="judge">
                <JudgeFullListPage />
              </RoleRoute>
            }
          />
          <Route
            path="/judge/full-reviews/:id"
            element={
              <RoleRoute allowedRole="judge">
                <JudgeFullReviewPage />
              </RoleRoute>
            }
          />
          <Route
            path="/judge/history"
            element={
              <RoleRoute allowedRole="judge">
                <JudgeHistoryPage />
              </RoleRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QualityProvider>
    </LanguageProvider>
  );
}
