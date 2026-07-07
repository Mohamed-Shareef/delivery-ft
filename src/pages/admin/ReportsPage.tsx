import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts'
import { TrendingUp, Package, CheckCircle, XCircle, Loader2, Users, Building2 } from 'lucide-react'
import { cn, formatCurrency } from '@/utils'
import { reportsService } from '@/services'

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}
function daysAgoStr(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}

export default function ReportsPage() {
  const [dateFrom, setDateFrom] = useState(daysAgoStr(29))
  const [dateTo,   setDateTo]   = useState(todayStr())
  const [tab,      setTab]      = useState<'drivers' | 'branches'>('drivers')

  const params = [dateFrom, dateTo] as const

  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ['reports-summary', ...params],
    queryFn: () => reportsService.getSummary(...params).then(r => r.data),
  })

  const { data: trend = [], isLoading: loadingTrend } = useQuery({
    queryKey: ['reports-trend', ...params],
    queryFn: () => reportsService.getDailyTrend(...params).then(r => r.data),
  })

  const { data: driverRows = [], isLoading: loadingDrivers } = useQuery({
    queryKey: ['reports-drivers', ...params],
    queryFn: () => reportsService.getDriverReport(...params).then(r => r.data),
    enabled: tab === 'drivers',
  })

  const { data: branchRows = [], isLoading: loadingBranches } = useQuery({
    queryKey: ['reports-branches', ...params],
    queryFn: () => reportsService.getBranchReport(...params).then(r => r.data),
    enabled: tab === 'branches',
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
          <p className="text-gray-500 text-sm mt-1">Delivery analytics and performance</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-gray-500 font-medium">From</label>
          <input
            type="date" value={dateFrom} max={dateTo}
            onChange={e => setDateFrom(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <label className="text-xs text-gray-500 font-medium">To</label>
          <input
            type="date" value={dateTo} min={dateFrom} max={todayStr()}
            onChange={e => setDateTo(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Summary Cards */}
      {loadingSummary ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>
      ) : summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SummaryCard
            icon={<Package className="w-5 h-5 text-blue-600" />}
            bg="bg-blue-50"
            label="Total Parcels"
            value={summary.total}
          />
          <SummaryCard
            icon={<CheckCircle className="w-5 h-5 text-green-600" />}
            bg="bg-green-50"
            label="Delivered"
            value={summary.delivered}
            sub={`${summary.success_rate}% success rate`}
          />
          <SummaryCard
            icon={<XCircle className="w-5 h-5 text-red-500" />}
            bg="bg-red-50"
            label="Failed"
            value={summary.failed}
          />
          <SummaryCard
            icon={<TrendingUp className="w-5 h-5 text-purple-600" />}
            bg="bg-purple-50"
            label="COD Collected"
            value={formatCurrency(summary.cod_collected)}
          />
        </div>
      )}

      {/* Trend Chart */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Daily Delivery Trend</h2>
        {loadingTrend ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-gray-400" /></div>
        ) : trend.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">No data for selected range</div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={trend} margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} tickFormatter={v => v.slice(5)} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip
                formatter={(v: number, name: string) => [v, name.charAt(0).toUpperCase() + name.slice(1)]}
                labelFormatter={l => `Date: ${l}`}
              />
              <Legend />
              <Line type="monotone" dataKey="total"     stroke="#6366f1" strokeWidth={2} dot={false} name="Total" />
              <Line type="monotone" dataKey="delivered" stroke="#22c55e" strokeWidth={2} dot={false} name="Delivered" />
              <Line type="monotone" dataKey="failed"    stroke="#ef4444" strokeWidth={2} dot={false} name="Failed" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Driver / Branch Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex border-b border-gray-100">
          <button
            onClick={() => setTab('drivers')}
            className={cn(
              'flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors',
              tab === 'drivers' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500 hover:text-gray-700'
            )}>
            <Users className="w-4 h-4" /> Driver Performance
          </button>
          <button
            onClick={() => setTab('branches')}
            className={cn(
              'flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors',
              tab === 'branches' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500 hover:text-gray-700'
            )}>
            <Building2 className="w-4 h-4" /> Branch Breakdown
          </button>
        </div>

        {tab === 'drivers' && (
          <DriverTable rows={driverRows} loading={loadingDrivers} />
        )}
        {tab === 'branches' && (
          <BranchTable rows={branchRows} loading={loadingBranches} />
        )}
      </div>

      {/* Bar Chart */}
      {tab === 'drivers' && driverRows.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Driver Deliveries (Top 10)</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={driverRows.slice(0, 10)}
              margin={{ top: 4, right: 16, bottom: 40, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="driver_name" tick={{ fontSize: 10 }} angle={-35} textAnchor="end" interval={0} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Legend verticalAlign="top" />
              <Bar dataKey="delivered" fill="#22c55e" name="Delivered" radius={[3, 3, 0, 0]} />
              <Bar dataKey="failed"    fill="#ef4444" name="Failed"    radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SummaryCard({ icon, bg, label, value, sub }: {
  icon: React.ReactNode; bg: string; label: string; value: any; sub?: string
}) {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
      <div className="flex items-center gap-3 mb-2">
        <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center', bg)}>{icon}</div>
        <span className="text-xs text-gray-500 font-medium">{label}</span>
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

function DriverTable({ rows, loading }: { rows: any[]; loading: boolean }) {
  if (loading) return <Centered><Loader2 className="w-5 h-5 animate-spin text-gray-400" /></Centered>
  if (!rows.length) return <Centered><p className="text-gray-400 text-sm">No driver data</p></Centered>

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-100">
            {['Driver', 'Status', 'Total', 'Delivered', 'Failed', 'Pending', 'Success %', 'COD'].map(h => (
              <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {rows.map(r => (
            <tr key={r.driver_id} className="hover:bg-gray-50">
              <td className="px-4 py-3">
                <p className="font-medium text-gray-900">{r.driver_name}</p>
                <p className="text-xs text-gray-400">{r.driver_phone}</p>
              </td>
              <td className="px-4 py-3">
                <span className="text-xs capitalize text-gray-500">{r.employment_status?.replace(/_/g, ' ')}</span>
              </td>
              <td className="px-4 py-3 font-medium">{r.total}</td>
              <td className="px-4 py-3 text-green-600 font-medium">{r.delivered}</td>
              <td className="px-4 py-3 text-red-500">{r.failed}</td>
              <td className="px-4 py-3 text-orange-500">{r.pending}</td>
              <td className="px-4 py-3">
                <SuccessBar pct={r.success_rate} />
              </td>
              <td className="px-4 py-3 text-gray-700">{formatCurrency(r.cod_collected)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function BranchTable({ rows, loading }: { rows: any[]; loading: boolean }) {
  if (loading) return <Centered><Loader2 className="w-5 h-5 animate-spin text-gray-400" /></Centered>
  if (!rows.length) return <Centered><p className="text-gray-400 text-sm">No branch data</p></Centered>

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-100">
            {['Branch', 'City', 'Total', 'Delivered', 'Failed', 'Success %', 'COD'].map(h => (
              <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {rows.map(r => (
            <tr key={r.branch_id} className="hover:bg-gray-50">
              <td className="px-4 py-3 font-medium text-gray-900">{r.branch_name}</td>
              <td className="px-4 py-3 text-gray-500">{r.city || '—'}</td>
              <td className="px-4 py-3 font-medium">{r.total}</td>
              <td className="px-4 py-3 text-green-600 font-medium">{r.delivered}</td>
              <td className="px-4 py-3 text-red-500">{r.failed}</td>
              <td className="px-4 py-3">
                <SuccessBar pct={r.success_rate} />
              </td>
              <td className="px-4 py-3 text-gray-700">{formatCurrency(r.cod_collected)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SuccessBar({ pct }: { pct: number }) {
  const color = pct >= 80 ? 'bg-green-500' : pct >= 50 ? 'bg-yellow-500' : 'bg-red-500'
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={cn('h-full rounded-full', color)} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-600">{pct}%</span>
    </div>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex justify-center items-center py-12">{children}</div>
}
