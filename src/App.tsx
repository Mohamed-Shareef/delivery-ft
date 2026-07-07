import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import type { Role } from '@/types'

// Layout
import MainLayout   from '@/components/layout/MainLayout'
import DriverLayout from '@/pages/driver/DriverLayout'

// Auth
import LoginPage from '@/pages/auth/LoginPage'
import SignupPage from '@/pages/auth/SignupPage'

// Driver pages
import DeliveriesPage from '@/pages/driver/DeliveriesPage'

// Admin pages
import AdminDashboard  from '@/pages/admin/DashboardPage'
import ParcelsPage     from '@/pages/admin/ParcelsPage'
import DriversPage     from '@/pages/admin/DriversPage'
import VehiclesPage    from '@/pages/admin/VehiclesPage'
import BranchesPage    from '@/pages/admin/BranchesPage'
import CustomersPage   from '@/pages/admin/CustomersPage'
import TrackingPage    from '@/pages/admin/TrackingPage'
import ReportsPage     from '@/pages/admin/ReportsPage'

// Super Admin pages
import SuperAdminDashboard from '@/pages/superadmin/DashboardPage'
import TenantsPage         from '@/pages/superadmin/TenantsPage'
import PlansPage           from '@/pages/superadmin/PlansPage'
import AnalyticsPage       from '@/pages/superadmin/AnalyticsPage'

// ─── Protected Route ──────────────────────────────────────────────────────────
function Protected({ children, roles }: { children: React.ReactNode; roles?: Role[] }) {
  const { isAuthenticated, user } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (roles && user && !roles.includes(user.role)) return <Navigate to="/login" replace />
  return <>{children}</>
}

// ─── Smart redirect after login ───────────────────────────────────────────────
function RootRedirect() {
  const { isAuthenticated, user } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role === 'super_admin') return <Navigate to="/superadmin/dashboard" replace />
  if (user?.role === 'driver')      return <Navigate to="/driver/deliveries" replace />
  return <Navigate to="/admin/dashboard" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      <Routes>
        {/* Root */}
        <Route path="/" element={<RootRedirect />} />

        {/* Auth */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        {/* Super Admin */}
        <Route path="/superadmin" element={
          <Protected roles={['super_admin']}>
            <MainLayout />
          </Protected>
        }>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<SuperAdminDashboard />} />
          <Route path="tenants"   element={<TenantsPage />} />
          <Route path="plans"     element={<PlansPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
        </Route>

        {/* Tenant Admin / Branch Manager / Dispatcher */}
        <Route path="/admin" element={
          <Protected roles={['tenant_admin', 'branch_manager', 'dispatcher']}>
            <MainLayout />
          </Protected>
        }>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="parcels"   element={<ParcelsPage />} />
          <Route path="drivers"   element={<DriversPage />} />
          <Route path="vehicles"  element={<VehiclesPage />} />
          <Route path="branches"  element={<BranchesPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="tracking"  element={<TrackingPage />} />
          <Route path="reports"   element={<ReportsPage />} />
        </Route>

        {/* Driver Portal */}
        <Route path="/driver" element={
          <Protected roles={['driver']}>
            <DriverLayout />
          </Protected>
        }>
          <Route index element={<Navigate to="deliveries" replace />} />
          <Route path="deliveries" element={<DeliveriesPage />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
