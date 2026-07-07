import { useState } from 'react'
import { Building2, Users, Package, TrendingUp, Plus, Search, Eye, Ban } from 'lucide-react'
import { cn, formatDate } from '@/utils'

const SAMPLE_TENANTS = [
  { id: '1', company_name: 'ST Courier Pvt Ltd',    email: 'admin@stcourier.com',   phone: '9876543210', plan: 'Enterprise', status: 'active',    drivers: 24, parcels_month: 3200, branches: 5, created_at: '2023-01-15' },
  { id: '2', company_name: 'SpeedEx Logistics',      email: 'admin@speedex.com',     phone: '9123456789', plan: 'Pro',        status: 'active',    drivers: 10, parcels_month: 1100, branches: 2, created_at: '2023-04-20' },
  { id: '3', company_name: 'BlueRock Delivery',      email: 'admin@bluerock.com',    phone: '9000000001', plan: 'Basic',      status: 'active',    drivers: 4,  parcels_month: 320,  branches: 1, created_at: '2023-07-10' },
  { id: '4', company_name: 'QuickShip India',        email: 'admin@quickship.com',   phone: '9000000002', plan: 'Pro',        status: 'suspended', drivers: 8,  parcels_month: 0,    branches: 2, created_at: '2023-09-05' },
]

const PLAN_COLORS: Record<string, string> = {
  Basic:      'bg-gray-100 text-gray-700',
  Pro:        'bg-blue-100 text-blue-700',
  Enterprise: 'bg-purple-100 text-purple-700',
}

export default function SuperAdminDashboard() {
  const [search, setSearch] = useState('')

  const filtered = SAMPLE_TENANTS.filter(t =>
    t.company_name.toLowerCase().includes(search.toLowerCase())
  )

  const totalDrivers  = SAMPLE_TENANTS.reduce((a, t) => a + t.drivers, 0)
  const totalParcels  = SAMPLE_TENANTS.reduce((a, t) => a + t.parcels_month, 0)
  const activeTenants = SAMPLE_TENANTS.filter(t => t.status === 'active').length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Super Admin Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Manage all courier companies</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium">
          <Plus className="w-4 h-4" /> Add Tenant
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Total Tenants',  value: SAMPLE_TENANTS.length, icon: Building2,   color: 'bg-blue-500' },
          { label: 'Active Tenants', value: activeTenants,          icon: TrendingUp,  color: 'bg-green-500' },
          { label: 'Total Drivers',  value: totalDrivers,           icon: Users,       color: 'bg-purple-500' },
          { label: 'Parcels / Month',value: totalParcels.toLocaleString(), icon: Package, color: 'bg-orange-500' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <div className={`w-9 h-9 ${s.color} rounded-lg flex items-center justify-center mb-3`}>
              <s.icon className="w-4 h-4 text-white" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tenants Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">All Tenants</h2>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search company..."
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['Company', 'Contact', 'Plan', 'Branches', 'Drivers', 'Parcels/Month', 'Status', 'Joined', ''].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(t => (
                <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3 font-semibold text-gray-900">{t.company_name}</td>
                  <td className="px-5 py-3">
                    <p className="text-gray-700">{t.email}</p>
                    <p className="text-xs text-gray-400">{t.phone}</p>
                  </td>
                  <td className="px-5 py-3">
                    <span className={cn('px-2 py-1 rounded-full text-xs font-medium', PLAN_COLORS[t.plan] || 'bg-gray-100 text-gray-600')}>
                      {t.plan}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-600">{t.branches}</td>
                  <td className="px-5 py-3 text-gray-600">{t.drivers}</td>
                  <td className="px-5 py-3 text-gray-600">{t.parcels_month.toLocaleString()}</td>
                  <td className="px-5 py-3">
                    <span className={cn('px-2 py-1 rounded-full text-xs font-medium capitalize',
                      t.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700')}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-xs text-gray-400">{formatDate(t.created_at)}</td>
                  <td className="px-5 py-3">
                    <div className="flex gap-2">
                      <button className="text-blue-500 hover:text-blue-700"><Eye className="w-4 h-4" /></button>
                      <button className="text-red-400 hover:text-red-600"><Ban className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
