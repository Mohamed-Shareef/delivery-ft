import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { branchService } from '@/services'
import { useResource } from '@/hooks/useResource'
import DataTable, { type Column } from '@/components/crud/DataTable'
import EntityModal, { type FieldDef } from '@/components/crud/EntityModal'
import { cn, STATUS_COLORS } from '@/utils'
import type { Branch } from '@/types'

const FIELDS: FieldDef[] = [
  { name: 'name', label: 'Branch name', required: true, placeholder: 'Chennai HQ' },
  { name: 'phone', label: 'Phone', placeholder: '044-12345678' },
  { name: 'address', label: 'Address', full: true, placeholder: 'Street address' },
  { name: 'city', label: 'City' },
  { name: 'state', label: 'State' },
  { name: 'postal_code', label: 'Postal code' },
  { name: 'country', label: 'Country' },
  { name: 'status', label: 'Status', type: 'select', options: [
    { value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' },
  ] },
]

export default function BranchesPage() {
  const { query, create, update, remove } = useResource<Branch>('branches', branchService)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<{ open: boolean; row?: Branch }>({ open: false })

  const rows = (query.data || []).filter(b =>
    b.name?.toLowerCase().includes(search.toLowerCase()) ||
    (b.city || '').toLowerCase().includes(search.toLowerCase())
  )

  const columns: Column<Branch>[] = [
    { key: 'name', header: 'Name', render: b => <span className="font-medium text-gray-900">{b.name}</span> },
    { key: 'city', header: 'City', render: b => b.city || '—' },
    { key: 'state', header: 'State', render: b => b.state || '—' },
    { key: 'phone', header: 'Phone', render: b => b.phone || '—' },
    { key: 'status', header: 'Status', render: b => (
      <span className={cn('px-2 py-1 rounded-full text-xs font-medium capitalize', STATUS_COLORS[b.status] || 'bg-gray-100 text-gray-700')}>
        {b.status}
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
          <h1 className="text-2xl font-bold text-gray-900">Branches</h1>
          <p className="text-gray-500 text-sm mt-1">{query.data?.length ?? 0} total branches</p>
        </div>
        <button onClick={() => setModal({ open: true })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
          <Plus className="w-4 h-4" /> New Branch
        </button>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or city…"
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
      </div>

      <DataTable
        columns={columns} rows={rows} loading={query.isLoading} rowKey={b => b.id}
        emptyText="No branches yet — create your first one"
        onEdit={b => setModal({ open: true, row: b })}
        onDelete={b => { if (confirm(`Delete branch "${b.name}"?`)) remove.mutate(b.id) }}
      />

      {modal.open && (
        <EntityModal
          title={modal.row ? 'Edit Branch' : 'New Branch'}
          fields={FIELDS} initial={modal.row || { status: 'active' }} isEdit={!!modal.row}
          submitting={create.isPending || update.isPending}
          onClose={() => setModal({ open: false })} onSubmit={onSubmit}
        />
      )}
    </div>
  )
}
