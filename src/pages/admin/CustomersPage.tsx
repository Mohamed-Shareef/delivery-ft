import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { customerService } from '@/services'
import { useResource } from '@/hooks/useResource'
import DataTable, { type Column } from '@/components/crud/DataTable'
import EntityModal, { type FieldDef } from '@/components/crud/EntityModal'
import type { Customer } from '@/types'

const FIELDS: FieldDef[] = [
  { name: 'name', label: 'Name', required: true, placeholder: 'Ramesh Kumar' },
  { name: 'phone', label: 'Phone', required: true, placeholder: '9876543210' },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'name@example.com' },
  { name: 'address_line1', label: 'Address', full: true, placeholder: 'House / street' },
  { name: 'city', label: 'City' },
  { name: 'state', label: 'State' },
  { name: 'postal_code', label: 'Postal code' },
  { name: 'country', label: 'Country' },
]

export default function CustomersPage() {
  const { query, create, update, remove } = useResource<Customer>('customers', customerService)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<{ open: boolean; row?: Customer }>({ open: false })

  const rows = (query.data || []).filter(c =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    (c.phone || '').includes(search)
  )

  const columns: Column<Customer>[] = [
    { key: 'name', header: 'Name', render: c => <span className="font-medium text-gray-900">{c.name}</span> },
    { key: 'phone', header: 'Phone', render: c => c.phone },
    { key: 'email', header: 'Email', render: c => c.email || '—' },
    { key: 'city', header: 'City', render: c => c.city || '—' },
    { key: 'address_line1', header: 'Address', className: 'max-w-[220px] truncate', render: c => c.address_line1 || '—' },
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
          <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
          <p className="text-gray-500 text-sm mt-1">{query.data?.length ?? 0} total customers</p>
        </div>
        <button onClick={() => setModal({ open: true })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
          <Plus className="w-4 h-4" /> New Customer
        </button>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or phone…"
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
      </div>

      <DataTable
        columns={columns} rows={rows} loading={query.isLoading} rowKey={c => c.id}
        emptyText="No customers yet — add your first one"
        onEdit={c => setModal({ open: true, row: c })}
        onDelete={c => { if (confirm(`Delete customer "${c.name}"?`)) remove.mutate(c.id) }}
      />

      {modal.open && (
        <EntityModal
          title={modal.row ? 'Edit Customer' : 'New Customer'}
          fields={FIELDS} initial={modal.row || {}} isEdit={!!modal.row}
          submitting={create.isPending || update.isPending}
          onClose={() => setModal({ open: false })} onSubmit={onSubmit}
        />
      )}
    </div>
  )
}
