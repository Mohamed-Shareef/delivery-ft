import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { vehicleService } from '@/services'
import { useResource } from '@/hooks/useResource'
import DataTable, { type Column } from '@/components/crud/DataTable'
import EntityModal, { type FieldDef } from '@/components/crud/EntityModal'
import { cn, STATUS_COLORS } from '@/utils'
import type { Vehicle } from '@/types'

const VEHICLE_STATUS: Record<string, string> = {
  available: 'bg-green-100 text-green-800',
  assigned: 'bg-blue-100 text-blue-800',
  maintenance: 'bg-yellow-100 text-yellow-800',
  inactive: 'bg-gray-100 text-gray-700',
}

const FIELDS: FieldDef[] = [
  { name: 'registration_number', label: 'Registration number', required: true, placeholder: 'TN01AB1234' },
  { name: 'vehicle_type', label: 'Type', type: 'select', required: true, options: [
    { value: 'bike', label: 'Bike' }, { value: 'scooter', label: 'Scooter' },
    { value: 'van', label: 'Van' }, { value: 'truck', label: 'Truck' },
  ] },
  { name: 'make', label: 'Make', placeholder: 'Tata' },
  { name: 'model', label: 'Model', placeholder: 'Ace' },
  { name: 'color', label: 'Color' },
  { name: 'capacity_kg', label: 'Capacity (kg)', type: 'number' },
  { name: 'insurance_expiry', label: 'Insurance expiry', type: 'text', placeholder: 'YYYY-MM-DD' },
  { name: 'status', label: 'Status', type: 'select', options: [
    { value: 'available', label: 'Available' }, { value: 'assigned', label: 'Assigned' },
    { value: 'maintenance', label: 'Maintenance' }, { value: 'inactive', label: 'Inactive' },
  ] },
]

export default function VehiclesPage() {
  const { query, create, update, remove } = useResource<Vehicle>('vehicles', vehicleService)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<{ open: boolean; row?: Vehicle }>({ open: false })

  const rows = (query.data || []).filter(v =>
    v.registration_number?.toLowerCase().includes(search.toLowerCase()) ||
    (v.make || '').toLowerCase().includes(search.toLowerCase())
  )

  const columns: Column<Vehicle>[] = [
    { key: 'registration_number', header: 'Reg #', render: v => <span className="font-mono font-medium text-gray-900">{v.registration_number}</span> },
    { key: 'vehicle_type', header: 'Type', render: v => <span className="capitalize">{v.vehicle_type}</span> },
    { key: 'make', header: 'Make / Model', render: v => [v.make, v.model].filter(Boolean).join(' ') || '—' },
    { key: 'capacity_kg', header: 'Capacity', render: v => v.capacity_kg ? `${v.capacity_kg} kg` : '—' },
    { key: 'status', header: 'Status', render: v => (
      <span className={cn('px-2 py-1 rounded-full text-xs font-medium capitalize', VEHICLE_STATUS[v.status] || STATUS_COLORS[v.status] || 'bg-gray-100 text-gray-700')}>
        {v.status}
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
          <h1 className="text-2xl font-bold text-gray-900">Vehicles</h1>
          <p className="text-gray-500 text-sm mt-1">{query.data?.length ?? 0} total vehicles</p>
        </div>
        <button onClick={() => setModal({ open: true })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
          <Plus className="w-4 h-4" /> New Vehicle
        </button>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by reg # or make…"
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
      </div>

      <DataTable
        columns={columns} rows={rows} loading={query.isLoading} rowKey={v => v.id}
        emptyText="No vehicles yet — add your first one"
        onEdit={v => setModal({ open: true, row: v })}
        onDelete={v => { if (confirm(`Delete vehicle "${v.registration_number}"?`)) remove.mutate(v.id) }}
      />

      {modal.open && (
        <EntityModal
          title={modal.row ? 'Edit Vehicle' : 'New Vehicle'}
          fields={FIELDS} initial={modal.row || { status: 'available' }} isEdit={!!modal.row}
          submitting={create.isPending || update.isPending}
          onClose={() => setModal({ open: false })} onSubmit={onSubmit}
        />
      )}
    </div>
  )
}
