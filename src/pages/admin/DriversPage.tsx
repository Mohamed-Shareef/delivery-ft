import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus, Search } from 'lucide-react'
import { driverService, branchService, vehicleService } from '@/services'
import { useResource } from '@/hooks/useResource'
import DataTable, { type Column } from '@/components/crud/DataTable'
import EntityModal, { type FieldDef } from '@/components/crud/EntityModal'
import { cn, STATUS_COLORS } from '@/utils'
import type { Driver, Branch, Vehicle } from '@/types'

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'on_duty', label: 'On duty' },
  { value: 'off_duty', label: 'Off duty' },
  { value: 'on_leave', label: 'On leave' },
  { value: 'suspended', label: 'Suspended' },
]

export default function DriversPage() {
  const { query, create, update, remove } = useResource<Driver>('drivers', driverService)
  const branches = useQuery<Branch[]>({ queryKey: ['branches'], queryFn: async () => (await branchService.getAll()).data })
  const vehicles = useQuery<Vehicle[]>({ queryKey: ['vehicles'], queryFn: async () => (await vehicleService.getAll()).data })

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modal, setModal] = useState<{ open: boolean; row?: Driver }>({ open: false })

  const branchName = (id?: string) => branches.data?.find(b => b.id === id)?.name || '—'

  const rows = (query.data || []).filter(d => {
    const matchSearch = d.name?.toLowerCase().includes(search.toLowerCase()) || (d.phone || '').includes(search)
    const matchStatus = statusFilter === 'all' || d.employment_status === statusFilter
    return matchSearch && matchStatus
  })

  const fields: FieldDef[] = [
    { name: 'name', label: 'Full name', required: true, full: true, placeholder: 'Driver name' },
    { name: 'email', label: 'Email', type: 'email', required: true, placeholder: 'driver@example.com' },
    { name: 'phone', label: 'Phone', required: true, placeholder: '9876543210' },
    { name: 'password', label: 'Password', type: 'password', required: true, hideOnEdit: true, placeholder: 'Min 6 chars' },
    { name: 'branch_id', label: 'Branch', type: 'select',
      options: (branches.data || []).map(b => ({ value: b.id, label: b.name })) },
    { name: 'vehicle_id', label: 'Vehicle', type: 'select',
      options: (vehicles.data || []).map(v => ({ value: v.id, label: v.registration_number })) },
    { name: 'license_number', label: 'License number' },
    { name: 'license_expiry', label: 'License expiry', placeholder: 'YYYY-MM-DD' },
    { name: 'employment_status', label: 'Status', type: 'select', options: STATUS_OPTIONS },
  ]

  const columns: Column<Driver>[] = [
    { key: 'name', header: 'Name', render: d => (
      <div>
        <p className="font-medium text-gray-900">{d.name}</p>
        <p className="text-xs text-gray-400">{d.email}</p>
      </div>
    ) },
    { key: 'phone', header: 'Phone', render: d => d.phone },
    { key: 'branch_id', header: 'Branch', render: d => branchName(d.branch_id) },
    { key: 'employment_status', header: 'Status', render: d => (
      <span className={cn('px-2 py-1 rounded-full text-xs font-medium capitalize', STATUS_COLORS[d.employment_status] || 'bg-gray-100 text-gray-700')}>
        {d.employment_status?.replace(/_/g, ' ')}
      </span>
    ) },
  ]

  const onSubmit = (values: Record<string, any>) => {
    const opts = { onSuccess: () => setModal({ open: false }) }
    if (modal.row) update.mutate({ id: modal.row.id, data: values }, opts)
    else create.mutate(values, opts)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Drivers</h1>
          <p className="text-gray-500 text-sm mt-1">{query.data?.length ?? 0} total drivers</p>
        </div>
        <button onClick={() => setModal({ open: true })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
          <Plus className="w-4 h-4" /> Add Driver
        </button>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or phone…"
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        {['all', ...STATUS_OPTIONS.map(s => s.value)].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={cn('px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors',
              statusFilter === s ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')}>
            {s.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns} rows={rows} loading={query.isLoading} rowKey={d => d.id}
        emptyText="No drivers yet — add your first one"
        onEdit={d => setModal({ open: true, row: d })}
        onDelete={d => { if (confirm(`Delete driver "${d.name}"?`)) remove.mutate(d.id) }}
      />

      {modal.open && (
        <EntityModal
          title={modal.row ? 'Edit Driver' : 'Add Driver'}
          fields={fields} initial={modal.row || { employment_status: 'active' }} isEdit={!!modal.row}
          submitting={create.isPending || update.isPending}
          onClose={() => setModal({ open: false })} onSubmit={onSubmit}
        />
      )}
    </div>
  )
}
