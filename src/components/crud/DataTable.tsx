import { Pencil, Trash2, Inbox } from 'lucide-react'

export interface Column<T> {
  key: string
  header: string
  render?: (row: T) => React.ReactNode
  className?: string
}

interface Props<T> {
  columns: Column<T>[]
  rows: T[]
  loading?: boolean
  emptyText?: string
  rowKey: (row: T) => string
  onEdit?: (row: T) => void
  onDelete?: (row: T) => void
}

export default function DataTable<T>({
  columns, rows, loading, emptyText = 'No records found', rowKey, onEdit, onDelete,
}: Props<T>) {
  const hasActions = !!(onEdit || onDelete)

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              {columns.map(c => (
                <th key={c.key} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">{c.header}</th>
              ))}
              {hasActions && <th className="px-4 py-3" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {rows.map(row => (
              <tr key={rowKey(row)} className="hover:bg-gray-50 transition-colors">
                {columns.map(c => (
                  <td key={c.key} className={`px-4 py-3 text-gray-700 ${c.className || ''}`}>
                    {c.render ? c.render(row) : (row as any)[c.key] ?? '—'}
                  </td>
                ))}
                {hasActions && (
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {onEdit && (
                        <button onClick={() => onEdit(row)} title="Edit"
                          className="text-gray-400 hover:text-blue-600 transition-colors">
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                      {onDelete && (
                        <button onClick={() => onDelete(row)} title="Delete"
                          className="text-gray-400 hover:text-red-600 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {loading && <div className="text-center py-12 text-gray-400">Loading…</div>}
        {!loading && rows.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <Inbox className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>{emptyText}</p>
          </div>
        )}
      </div>
    </div>
  )
}
