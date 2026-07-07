import { useState } from 'react'
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom'
import { cn } from '@/utils'
import { useAuthStore } from '@/store/authStore'
import {
  LayoutDashboard, Users, GitBranch, Truck, Package,
  MapPin, BarChart2, Settings, LogOut, Menu, X,
  Building2, ChevronDown, Bell, User,
} from 'lucide-react'

const adminNav = [
  { label: 'Dashboard',  icon: LayoutDashboard, href: '/admin/dashboard' },
  { label: 'Parcels',    icon: Package,         href: '/admin/parcels' },
  { label: 'Drivers',    icon: Users,           href: '/admin/drivers' },
  { label: 'Vehicles',   icon: Truck,           href: '/admin/vehicles' },
  { label: 'Branches',   icon: GitBranch,       href: '/admin/branches' },
  { label: 'Customers',  icon: User,            href: '/admin/customers' },
  { label: 'Live Track', icon: MapPin,          href: '/admin/tracking' },
  { label: 'Reports',    icon: BarChart2,        href: '/admin/reports' },
]

const superAdminNav = [
  { label: 'Dashboard',  icon: LayoutDashboard, href: '/superadmin/dashboard' },
  { label: 'Tenants',    icon: Building2,       href: '/superadmin/tenants' },
  { label: 'Plans',      icon: Settings,        href: '/superadmin/plans' },
  { label: 'Analytics',  icon: BarChart2,        href: '/superadmin/analytics' },
]

export default function MainLayout() {
  const { user, clearAuth, hasRole } = useAuthStore()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const nav = hasRole('super_admin') ? superAdminNav : adminNav

  const handleLogout = () => {
    clearAuth()
    navigate('/login')
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className={cn(
        'bg-gray-900 text-white flex flex-col transition-all duration-300 flex-shrink-0',
        sidebarOpen ? 'w-64' : 'w-16'
      )}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-700">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <Truck className="w-4 h-4 text-white" />
          </div>
          {sidebarOpen && (
            <span className="font-bold text-sm truncate">Courier System</span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 overflow-y-auto">
          {nav.map((item) => {
            const active = location.pathname === item.href
            return (
              <Link key={item.href} to={item.href}
                className={cn(
                  'flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg text-sm transition-colors',
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                )}
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                {sidebarOpen && <span>{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        {/* User + Logout */}
        <div className="border-t border-gray-700 p-4">
          {sidebarOpen ? (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-white truncate">{user?.name}</p>
                <p className="text-xs text-gray-400 truncate capitalize">{user?.role?.replace('_', ' ')}</p>
              </div>
              <button onClick={handleLogout} className="text-gray-400 hover:text-red-400">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button onClick={handleLogout} className="w-full flex justify-center text-gray-400 hover:text-red-400">
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between flex-shrink-0">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-gray-500 hover:text-gray-700">
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-4">
            <button className="relative text-gray-500 hover:text-gray-700">
              <Bell className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full text-xs" />
            </button>
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <div className="w-7 h-7 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <span className="font-medium">{user?.name}</span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
