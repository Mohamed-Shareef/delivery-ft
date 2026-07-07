import { Package, Users, Truck, CheckCircle, XCircle, Clock, GitBranch } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { dashboardService } from '@/services'
import type { DashboardStats } from '@/types'

const weeklyData = [
  { day: 'Mon', delivered: 42, failed: 3 },
  { day: 'Tue', delivered: 58, failed: 5 },
  { day: 'Wed', delivered: 51, failed: 2 },
  { day: 'Thu', delivered: 67, failed: 4 },
  { day: 'Fri', delivered: 73, failed: 6 },
  { day: 'Sat', delivered: 89, failed: 3 },
  { day: 'Sun', delivered: 34, failed: 2 },
]

const STAT_CARDS: { key: keyof DashboardStats; label: string; icon: any; color: string }[] = [
  { key: 'total_parcels',    label: 'Total Parcels',    icon: Package,     color: 'bg-blue-500' },
  { key: 'delivered_today',  label: 'Delivered Today',  icon: CheckCircle, color: 'bg-green-500' },
  { key: 'out_for_delivery', label: 'Out for Delivery', icon: Truck,       color: 'bg-purple-500' },
  { key: 'pending',          label: 'Pending',          icon: Clock,       color: 'bg-yellow-500' },
  { key: 'failed_today',     label: 'Failed Today',     icon: XCircle,     color: 'bg-red-500' },
  { key: 'active_drivers',   label: 'Active Drivers',   icon: Users,       color: 'bg-indigo-500' },
  { key: 'total_drivers',    label: 'Total Drivers',    icon: Users,       color: 'bg-cyan-500' },
  { key: 'total_branches',   label: 'Branches',         icon: GitBranch,   color: 'bg-teal-500' },
]

const recentParcels = [
  { id: 'TRK-20240101-A1B2C3', customer: 'Ramesh Kumar',   status: 'delivered',        driver: 'Karthik S', time: '10 mins ago' },
  { id: 'TRK-20240101-D4E5F6', customer: 'Priya Sharma',   status: 'out_for_delivery', driver: 'Vijay R',   time: '25 mins ago' },
  { id: 'TRK-20240101-G7H8I9', customer: 'Arun Patel',     status: 'failed',           driver: 'Suresh M',  time: '45 mins ago' },
  { id: 'TRK-20240101-J1K2L3', customer: 'Sunita Devi',    status: 'pending',          driver: '—',         time: '1 hr ago' },
  { id: 'TRK-20240101-M4N5O6', customer: 'Mohammed Ali',   status: 'delivered',        driver: 'Ravi K',    time: '2 hrs ago' },
]

const STATUS_BADGE: Record<string, string> = {
  delivered:        'bg-green-100 text-green-700',
  out_for_delivery: 'bg-purple-100 text-purple-700',
  failed:           'bg-red-100 text-red-700',
  pending:          'bg-yellow-100 text-yellow-700',
  assigned:         'bg-blue-100 text-blue-700',
}

export default function AdminDashboard() {
  const { user } = useAuthStore()
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats'],
    queryFn: async () => (await dashboardService.getStats()).data,
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Welcome back, {user?.name}! Here's what's happening today.</p>
      </div>

      {/* Stats Grid — live from the database */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {STAT_CARDS.map((s) => (
          <div key={s.key} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className={`w-9 h-9 ${s.color} rounded-lg flex items-center justify-center mb-3`}>
              <s.icon className="w-4 h-4 text-white" />
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {isLoading ? '…' : stats?.[s.key] ?? 0}
            </p>
            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Weekly deliveries */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Weekly Deliveries</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="delivered" fill="#3b82f6" radius={[4,4,0,0]} />
              <Bar dataKey="failed"    fill="#ef4444" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Trend */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Delivery Trend</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Line type="monotone" dataKey="delivered" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Parcels */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">Recent Parcels</h2>
          <a href="/admin/parcels" className="text-sm text-blue-600 hover:underline">View all</a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Tracking #</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Customer</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Driver</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {recentParcels.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-3 font-mono text-xs text-blue-600">{p.id}</td>
                  <td className="px-6 py-3 font-medium text-gray-900">{p.customer}</td>
                  <td className="px-6 py-3 text-gray-600">{p.driver}</td>
                  <td className="px-6 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${STATUS_BADGE[p.status] || 'bg-gray-100 text-gray-600'}`}>
                      {p.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-gray-400 text-xs">{p.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
