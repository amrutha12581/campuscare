import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { RoleGuard, RequireAuth, GuestOnly } from './components/RouteGuards'
import { WorkspaceLayout } from './components/WorkspaceLayout'
import ChangePasswordPage from './pages/ChangePasswordPage'
import LoginPage from './pages/LoginPage'
import StudentStaffDashboard from './pages/StudentStaffDashboard'
import MyComplaintsPage from './pages/MyComplaintsPage'
import NewComplaintPage, { ComplaintSubmittedPage } from './pages/NewComplaintPage'
import EditComplaintPage from './pages/EditComplaintPage'
import { useAuth } from './auth/AuthProvider'
import AuthorityInboxPage from './pages/AuthorityInboxPage'
import AuthorityDashboardPage from './pages/AuthorityDashboardPage'
import ProctorStudentsPage from './pages/ProctorStudentsPage'
import AuthorityComplaintDetailPage from './pages/AuthorityComplaintDetailPage'

function ComplaintsLanding() {
  const { user } = useAuth()
  return user?.role === 'STUDENT' || user?.role === 'STAFF' ? <MyComplaintsPage /> : <AuthorityInboxPage />
}

function OverviewLanding() {
  const { user } = useAuth()
  return user && ['STUDENT', 'STAFF'].includes(user.role) ? <StudentStaffDashboard /> : <AuthorityDashboardPage />
}

export default function App() {
  return <AuthProvider>
    <Routes>
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route element={<RequireAuth><Outlet /></RequireAuth>}>
        <Route path="/change-password" element={<ChangePasswordPage />} />
        <Route element={<WorkspaceLayout><Outlet /></WorkspaceLayout>}>
          <Route index element={<OverviewLanding />} />
          <Route path="complaints" element={<ComplaintsLanding />} />
          <Route path="complaints/new" element={<RoleGuard roles={['STUDENT', 'STAFF', 'PROCTOR']}><NewComplaintPage /></RoleGuard>} />
          <Route path="complaints/submitted" element={<RoleGuard roles={['STUDENT', 'STAFF', 'PROCTOR']}><ComplaintSubmittedPage /></RoleGuard>} />
          <Route path="complaints/:complaintId/edit" element={<RoleGuard roles={['STUDENT', 'STAFF', 'PROCTOR']}><EditComplaintPage /></RoleGuard>} />
          <Route path="complaints/:complaintId" element={<AuthorityComplaintDetailPage />} />
          <Route path="students" element={<RoleGuard roles={['PROCTOR']}><ProctorStudentsPage /></RoleGuard>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  </AuthProvider>
}
