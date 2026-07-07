import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Search, Plus, Zap, Eye, Package, X, ChevronDown, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { cn, STATUS_COLORS, PRIORITY_COLORS, formatDate } from '@/utils'
import { parcelService, driverService } from '@/services'
import type { Driver } from '@/types'

const STATUS_FILTERS = ['all', 'pending', 'assigned', 'out_for_delivery', 'delivered', 'failed']

const TRANSITION_LABELS: Record<string, string[]> = {
  pending:          ['Mark Assigned', 'Mark Failed'],
  assigned:         ['Out for Delivery', 'Mark Failed'],
  out_for_delivery: ['Mark Arrived', 'Mark Failed'],
  arrived:          ['Send OTP', 'Mark Failed'],
  otp_sent:         ['Mark Delivered', 'Mark Failed'],
  failed:           ['Re-open (Pending)'],
}
const TRANSITION_VALUES: Record<string, string[]> = {
  pending:          ['assigned', 'failed'],
  assigned:         ['out_for_delivery', 'failed'],
  out_for_delivery: ['arrived', 'failed'],
  arrived:          ['otp_sent', 'failed'],
  otp_sent:         ['delivered', 'failed'],
  failed:           ['pending'],
}

export default function ParcelsPage() {
  const [search, setSearch]           = useState('')
  const [statusFilter, setStatus]     = useState('all')
  const [showCreate, setShowCreate]   = useState(false)
  const [viewParcel, setViewParcel]   = useState<any>(null)
  const qc = useQueryClient()

  const { data: parcels = [], isLoading } = useQuery({
    queryKey: ['parcels', statusFilter, search],
    queryFn: () =>
      parcelService.getAll({
        ...(statusFilter !== 'all' && { status: statusFilter }),
        ...(search && { search }),
      }).then(r => r.data),
    refetchInterval: 30000,
  })

  const autoAssignMutation = useMutation({
    mutationFn: () => parcelService.autoAssign(),
    onSuccess: (res) => {
      toast.success(res.data.message || 'Auto-assigned successfully')
      qc.invalidateQueries({ queryKey: ['parcels'] })
    },
    onError: () => toast.error('Auto-assign failed'),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      parcelService.update(id, { status }),
    onSuccess: () => {
      toast.success('Status updated')
      qc.invalidateQueries({ queryKey: ['parcels'] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.detail || 'Failed to update status'),
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Parcels</h1>
          <p className="text-gray-500 text-sm mt-1">{parcels.length} parcels</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => autoAssignMutation.mutate()}
            disabled={autoAssignMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white rounded-lg text-sm font-medium transition-colors">
            {autoAssignMutation.isPending
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <Zap className="w-4 h-4" />}
            Auto Assign
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
            <Plus className="w-4 h-4" /> New Parcel
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search tracking number..."
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUS_FILTERS.map(s => (
            <button key={s} onClick={() => setStatus(s)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors',
                statusFilter === s ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              )}>
              {s.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-gray-400">
            <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading parcels…
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Tracking #</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Customer</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Delivery Address</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Priority</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Weight</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">COD</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Driver</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {parcels.map((p: any) => (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-blue-600 font-medium">{p.tracking_number}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{p.customer_name || '—'}</p>
                      <p className="text-xs text-gray-400">{p.customer_phone}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs max-w-[160px] truncate">{p.delivery_address}</td>
                    <td className="px-4 py-3">
                      <span className={cn('px-2 py-1 rounded-full text-xs font-medium capitalize', PRIORITY_COLORS[p.delivery_priority])}>
                        {p.delivery_priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{p.weight_kg} kg</td>
                    <td className="px-4 py-3 text-gray-600">
                      {p.cod_amount > 0 ? `₹${p.cod_amount}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{p.driver_name || '—'}</td>
                    <td className="px-4 py-3">
                      {TRANSITION_VALUES[p.status]?.length ? (
                        <StatusDropdown
                          current={p.status}
                          onChange={newStatus => statusMutation.mutate({ id: p.id, status: newStatus })}
                        />
                      ) : (
                        <span className={cn('px-2 py-1 rounded-full text-xs font-medium capitalize', STATUS_COLORS[p.status])}>
                          {p.status.replace(/_/g, ' ')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">{formatDate(p.created_at)}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => setViewParcel(p)} className="text-gray-400 hover:text-blue-600 transition-colors">
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {parcels.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No parcels found</p>
              </div>
            )}
          </div>
        )}
      </div>

      {showCreate && (
        <CreateParcelModal
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false)
            qc.invalidateQueries({ queryKey: ['parcels'] })
          }}
        />
      )}

      {viewParcel && (
        <ParcelDetailModal parcel={viewParcel} onClose={() => setViewParcel(null)} />
      )}
    </div>
  )
}

// ── Status Dropdown ───────────────────────────────────────────────────────────

function StatusDropdown({ current, onChange }: { current: string; onChange: (s: string) => void }) {
  const [open, setOpen] = useState(false)
  const nexts = TRANSITION_VALUES[current] || []
  const labels = TRANSITION_LABELS[current] || []

  return (
    <div className="relative inline-block">
      <button
        onClick={() => setOpen(o => !o)}
        className={cn('flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium capitalize', STATUS_COLORS[current])}>
        {current.replace(/_/g, ' ')}
        <ChevronDown className="w-3 h-3" />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 z-20 bg-white border border-gray-200 rounded-lg shadow-lg min-w-[160px]">
          {nexts.map((s, i) => (
            <button
              key={s}
              onClick={() => { onChange(s); setOpen(false) }}
              className="w-full text-left px-3 py-2 text-xs hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg">
              {labels[i] || s.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Create Parcel Modal ───────────────────────────────────────────────────────

type CreateForm = {
  sender_name: string; sender_phone: string; pickup_address: string
  customer_name: string; customer_phone: string
  delivery_address: string; delivery_city: string; delivery_postal: string
  parcel_type: string; weight_kg: number; delivery_priority: string
  cod_amount: number; delivery_instructions: string
  assigned_driver_id: string
}

function CreateParcelModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<CreateForm>({
    defaultValues: { delivery_priority: 'medium', weight_kg: 0, cod_amount: 0 },
  })

  const { data: drivers = [] } = useQuery<Driver[]>({
    queryKey: ['drivers'],
    queryFn: () => driverService.getAll().then(r => r.data),
  })

  const onSubmit = async (data: CreateForm) => {
    try {
      await parcelService.create({
        ...data,
        weight_kg: Number(data.weight_kg),
        cod_amount: Number(data.cod_amount),
        assigned_driver_id: data.assigned_driver_id || undefined,
      })
      toast.success('Parcel created!')
      onCreated()
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to create parcel')
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b sticky top-0 bg-white z-10">
          <h2 className="text-lg font-semibold text-gray-900">Create New Parcel</h2>
          <button onClick={onClose}><X className="w-5 h-5 text-gray-400 hover:text-gray-600" /></button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          {/* Sender */}
          <section>
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Sender Details</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <input
                  placeholder="Sender Name *"
                  {...register('sender_name', { required: 'Required' })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {errors.sender_name && <p className="text-red-500 text-xs mt-1">{errors.sender_name.message}</p>}
              </div>
              <div>
                <input
                  placeholder="Phone *"
                  {...register('sender_phone', { required: 'Required' })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {errors.sender_phone && <p className="text-red-500 text-xs mt-1">{errors.sender_phone.message}</p>}
              </div>
              <input
                placeholder="Pickup Address"
                {...register('pickup_address')}
                className="col-span-2 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </section>

          {/* Customer */}
          <section>
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Customer / Delivery Details</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <input
                  placeholder="Customer Name *"
                  {...register('customer_name', { required: 'Required' })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {errors.customer_name && <p className="text-red-500 text-xs mt-1">{errors.customer_name.message}</p>}
              </div>
              <div>
                <input
                  placeholder="Phone *"
                  {...register('customer_phone', { required: 'Required' })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {errors.customer_phone && <p className="text-red-500 text-xs mt-1">{errors.customer_phone.message}</p>}
              </div>
              <div className="col-span-2">
                <input
                  placeholder="Delivery Address *"
                  {...register('delivery_address', { required: 'Required' })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {errors.delivery_address && <p className="text-red-500 text-xs mt-1">{errors.delivery_address.message}</p>}
              </div>
              <input
                placeholder="City"
                {...register('delivery_city')}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                placeholder="Postal Code"
                {...register('delivery_postal')}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </section>

          {/* Parcel Details */}
          <section>
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Parcel Details</h3>
            <div className="grid grid-cols-2 gap-3">
              <select
                {...register('parcel_type')}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Parcel Type</option>
                <option value="document">Document</option>
                <option value="parcel">Parcel</option>
                <option value="fragile">Fragile</option>
                <option value="electronics">Electronics</option>
              </select>
              <input
                type="number" step="0.1" min="0"
                placeholder="Weight (kg)"
                {...register('weight_kg')}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                {...register('delivery_priority')}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
                <option value="urgent">Urgent</option>
              </select>
              <input
                type="number" min="0"
                placeholder="COD Amount (₹)"
                {...register('cod_amount')}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <textarea
                placeholder="Delivery Instructions"
                {...register('delivery_instructions')}
                className="col-span-2 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={2}
              />
            </div>
          </section>

          {/* Driver Assignment */}
          <section>
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Assign Driver (optional)</h3>
            <select
              {...register('assigned_driver_id')}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">No driver — assign later</option>
              {(drivers as Driver[])
                .filter(d => ['active', 'on_duty'].includes(d.employment_status))
                .map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.phone})</option>
                ))
              }
            </select>
          </section>

          <div className="flex gap-3 pt-2">
            <button
              type="button" onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm hover:bg-gray-50">
              Cancel
            </button>
            <button
              type="submit" disabled={isSubmitting}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Parcel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Parcel Detail Modal ───────────────────────────────────────────────────────

function ParcelDetailModal({ parcel, onClose }: { parcel: any; onClose: () => void }) {
  const rows = [
    ['Tracking #', parcel.tracking_number],
    ['Status', parcel.status?.replace(/_/g, ' ')],
    ['Priority', parcel.delivery_priority],
    ['Type', parcel.parcel_type || '—'],
    ['Weight', `${parcel.weight_kg} kg`],
    ['COD', parcel.cod_amount > 0 ? `₹${parcel.cod_amount}` : '—'],
    ['Sender', `${parcel.sender_name || '—'} · ${parcel.sender_phone || ''}`],
    ['Customer', `${parcel.customer_name || '—'} · ${parcel.customer_phone || ''}`],
    ['Pickup', parcel.pickup_address || '—'],
    ['Delivery', parcel.delivery_address],
    ['Driver', parcel.driver_name || '—'],
    ['Attempts', parcel.attempt_count || 0],
    ['Instructions', parcel.delivery_instructions || '—'],
    ['Created', formatDate(parcel.created_at)],
  ]

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b">
          <h2 className="text-base font-semibold text-gray-900">Parcel Details</h2>
          <button onClick={onClose}><X className="w-5 h-5 text-gray-400 hover:text-gray-600" /></button>
        </div>
        <div className="p-5 space-y-2">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between text-sm py-1 border-b border-gray-50">
              <span className="text-gray-500 font-medium">{label}</span>
              <span className="text-gray-800 text-right max-w-[200px]">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
