import { useEffect, useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader } from '@googlemaps/js-api-loader'
import {
  MapPin, Navigation, Phone, CheckCircle, XCircle,
  Loader2, Package, Truck, Clock, IndianRupee, AlertCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { cn } from '@/utils'
import { useAuthStore } from '@/store/authStore'
import api from '@/services/api'

const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string

// ── API helpers ───────────────────────────────────────────────────────────────
const fetchMyDeliveries = () => api.get('/delivery/me/parcels').then(r => r.data)
const updateStatus = (body: object) => api.post('/delivery/update-status', body).then(r => r.data)

// ── Status colors & labels ────────────────────────────────────────────────────
const STATUS_PILL: Record<string, string> = {
  assigned:         'bg-blue-100 text-blue-700',
  out_for_delivery: 'bg-indigo-100 text-indigo-700',
  arrived:          'bg-orange-100 text-orange-700',
  otp_sent:         'bg-cyan-100 text-cyan-700',
  delivered:        'bg-green-100 text-green-700',
  failed:           'bg-red-100 text-red-700',
}

const STATUS_LABEL: Record<string, string> = {
  assigned:         'Assigned',
  out_for_delivery: 'En Route',
  arrived:          'Arrived',
  otp_sent:         'OTP Sent',
  delivered:        'Delivered',
  failed:           'Failed',
}

// ── Map singleton ─────────────────────────────────────────────────────────────
let mapsPromise: Promise<void> | null = null
function loadMaps() {
  if (!mapsPromise) {
    mapsPromise = new Loader({
      apiKey: MAPS_KEY,
      version: 'weekly',
      libraries: ['places'],
    }).load()
  }
  return mapsPromise
}

// ─────────────────────────────────────────────────────────────────────────────
export default function DeliveriesPage() {
  const { user } = useAuthStore()
  const qc = useQueryClient()

  const { data, isLoading, error } = useQuery({
    queryKey: ['my-deliveries'],
    queryFn: fetchMyDeliveries,
    refetchInterval: 30000,
  })

  const mutation = useMutation({
    mutationFn: updateStatus,
    onSuccess: () => {
      toast.success('Status updated!')
      qc.invalidateQueries({ queryKey: ['my-deliveries'] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.detail || 'Failed to update'),
  })

  const [failReason, setFailReason] = useState('')
  const [showFailModal, setShowFailModal] = useState<string | null>(null)

  const driver    = data?.driver
  const stats     = data?.stats || {}
  const active    = data?.active || []
  const doneToday = data?.done_today || []

  // Current parcel = first active one
  const current = active[0] || null
  // Next up = second in list
  const nextUp = active[1] || null

  const handleStatus = (parcelId: string, status: string, extras?: object) => {
    // Get browser location if we can
    if (navigator.geolocation && (status === 'delivered' || status === 'arrived')) {
      navigator.geolocation.getCurrentPosition(
        (pos) => mutation.mutate({
          parcel_id: parcelId, status,
          driver_lat: pos.coords.latitude, driver_lng: pos.coords.longitude,
          ...extras,
        }),
        () => mutation.mutate({ parcel_id: parcelId, status, ...extras }),
        { timeout: 3000 }
      )
    } else {
      mutation.mutate({ parcel_id: parcelId, status, ...extras })
    }
  }

  if (isLoading) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-gray-400">
      <Loader2 className="w-8 h-8 animate-spin" />
      <p className="text-sm">Loading your deliveries…</p>
    </div>
  )

  if (error) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-red-400">
      <AlertCircle className="w-8 h-8" />
      <p className="text-sm">Could not load deliveries. Check your connection.</p>
    </div>
  )

  return (
    <div className="space-y-5">

      {/* ── Driver Profile Header ── */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-shrink-0">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-800 flex items-center justify-center text-white font-bold text-xl font-mono">
            {(user?.name || driver?.name || 'D').charAt(0).toUpperCase()}
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full border-2 border-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-900 truncate">{driver?.name || user?.name}</h1>
          <div className="flex flex-wrap gap-2 mt-1 text-xs text-gray-500">
            <span className="font-mono text-gray-700">{user?.email}</span>
            {driver?.phone && <><span>·</span><span>{driver.phone}</span></>}
          </div>
        </div>
        <div className="ml-auto">
          <span className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold',
            driver?.employment_status === 'on_duty' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
          )}>
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
            {driver?.employment_status === 'on_duty' ? 'On Duty' : 'Active'}
          </span>
        </div>
      </div>

      {/* ── KPI Row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard
          icon={<CheckCircle className="w-3.5 h-3.5" />}
          label="Delivered"
          value={`${stats.delivered_today ?? 0}`}
          sub={`/ ${stats.total_today ?? 0} total`}
          color="green"
          pct={stats.total_today ? (stats.delivered_today / stats.total_today) * 100 : 0}
        />
        <KpiCard
          icon={<Clock className="w-3.5 h-3.5" />}
          label="Pending"
          value={`${stats.pending ?? 0}`}
          sub="stops left"
          color="indigo"
          pct={stats.total_today ? (stats.pending / stats.total_today) * 100 : 0}
        />
        <KpiCard
          icon={<Package className="w-3.5 h-3.5" />}
          label="Total Today"
          value={`${stats.total_today ?? 0}`}
          sub="parcels"
          color="purple"
          pct={100}
        />
        <KpiCard
          icon={<IndianRupee className="w-3.5 h-3.5" />}
          label="COD Collected"
          value={`₹${stats.cod_collected ?? 0}`}
          sub="today"
          color="amber"
          pct={100}
        />
      </div>

      {/* ── No parcels state ── */}
      {active.length === 0 && doneToday.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
          <div className="w-14 h-14 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-7 h-7 text-green-500" />
          </div>
          <h2 className="text-lg font-semibold text-gray-900">No deliveries assigned yet</h2>
          <p className="text-gray-400 text-sm mt-2">Your deliveries will appear here once assigned by the dispatcher.</p>
        </div>
      )}

      {/* ── Shift complete ── */}
      {active.length === 0 && doneToday.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 text-center">
          <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-7 h-7 text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">All {doneToday.length} deliveries complete!</h2>
          <p className="text-gray-400 text-sm mt-2 max-w-xs mx-auto">
            Great job! ₹{stats.cod_collected} COD collected today.
          </p>
        </div>
      )}

      {/* ── Two-column layout when there are active parcels ── */}
      {active.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-5 items-start">

          {/* LEFT: current job + route spine */}
          <div className="space-y-5">
            {current && (
              <CurrentJobCard
                parcel={current}
                stopNum={doneToday.length + 1}
                totalStops={active.length + doneToday.length}
                onStatus={(status, extras) => handleStatus(current.id, status, extras)}
                pending={mutation.isPending}
                onFail={() => setShowFailModal(current.id)}
              />
            )}

            {/* Route Spine */}
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-base font-bold text-gray-900">Today's Route</h3>
                <span className="text-xs text-gray-400">
                  <span className="font-mono font-semibold text-gray-700">{active.length}</span> stops remaining
                </span>
              </div>
              <SpineList
                doneToday={doneToday}
                active={active}
              />
            </div>
          </div>

          {/* RIGHT: sticky map + next up */}
          <div className="lg:sticky lg:top-20 space-y-4">
            {current && MAPS_KEY && (
              <MapPanel parcel={current} />
            )}
            {!MAPS_KEY && current && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-indigo-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm text-gray-900">{current.delivery_address}</p>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(current.delivery_address)}&travelmode=driving`}
                      target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 mt-3 text-xs font-semibold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg hover:bg-indigo-100">
                      <Navigation className="w-3.5 h-3.5" /> Open in Google Maps
                    </a>
                  </div>
                </div>
              </div>
            )}
            {nextUp && <NextUpCard parcel={nextUp} stopNum={doneToday.length + 2} />}
          </div>
        </div>
      )}

      {/* ── Fail reason modal ── */}
      {showFailModal && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-4">
            <h3 className="font-bold text-gray-900">Mark as Failed</h3>
            <p className="text-sm text-gray-500">What was the reason for the failed delivery?</p>
            <textarea
              value={failReason}
              onChange={e => setFailReason(e.target.value)}
              placeholder="e.g. Customer not available, wrong address..."
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-300 resize-none"
              rows={3}
            />
            <div className="flex gap-3">
              <button
                onClick={() => { setShowFailModal(null); setFailReason('') }}
                className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm hover:bg-gray-50">
                Cancel
              </button>
              <button
                onClick={() => {
                  handleStatus(showFailModal, 'failed', { failed_reason: failReason })
                  setShowFailModal(null)
                  setFailReason('')
                }}
                disabled={!failReason.trim()}
                className="flex-1 px-4 py-2.5 bg-red-500 text-white rounded-xl text-sm font-semibold hover:bg-red-600 disabled:opacity-50">
                Confirm Failed
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── KPI Card ─────────────────────────────────────────────────────────────────

function KpiCard({ icon, label, value, sub, color, pct }: {
  icon: React.ReactNode; label: string; value: string; sub: string; color: string; pct: number
}) {
  const colors: Record<string, string> = {
    green:  'bg-green-500',
    indigo: 'bg-indigo-500',
    purple: 'bg-purple-500',
    amber:  'bg-amber-500',
  }
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3.5 relative overflow-hidden">
      <div className="flex items-center gap-1.5 text-gray-400 mb-2 text-xs">{icon}{label}</div>
      <p className="font-mono font-bold text-2xl text-gray-900 leading-none">{value}</p>
      <p className="text-xs text-gray-400 mt-1">{sub}</p>
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-100">
        <div className={cn('h-full', colors[color])} style={{ width: `${Math.min(pct, 100)}%`, transition: 'width 0.6s ease' }} />
      </div>
    </div>
  )
}

// ── Current Job Card ──────────────────────────────────────────────────────────

function CurrentJobCard({ parcel, stopNum, totalStops, onStatus, pending, onFail }: {
  parcel: any; stopNum: number; totalStops: number
  onStatus: (status: string, extras?: object) => void
  pending: boolean; onFail: () => void
}) {
  const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(parcel.delivery_address)}&travelmode=driving`

  const actionButtons: { label: string; status: string; style: string }[] = []
  if (parcel.status === 'assigned')         actionButtons.push({ label: 'Start Delivery', status: 'out_for_delivery', style: 'bg-indigo-600 text-white' })
  if (parcel.status === 'out_for_delivery') actionButtons.push({ label: 'I\'ve Arrived', status: 'arrived', style: 'bg-orange-500 text-white' })
  if (['arrived', 'otp_sent'].includes(parcel.status)) actionButtons.push({ label: '✓ Confirm Delivered', status: 'delivered', style: 'bg-green-600 text-white' })

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-md overflow-hidden relative">
      {/* Subtle brand glow */}
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(120% 70% at 100% 0%, rgba(99,102,241,0.07) 0%, transparent 60%)' }} />

      <div className="p-5 relative">
        {/* Top row */}
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-bold tracking-widest uppercase text-gray-400">
            Current · Stop {stopNum} of {totalStops}
          </span>
          <span className={cn('px-2.5 py-1 rounded-full text-xs font-semibold', STATUS_PILL[parcel.status])}>
            {STATUS_LABEL[parcel.status]}
          </span>
        </div>

        {/* Customer + Address */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold text-gray-900 truncate">{parcel.customer_name || 'Customer'}</h2>
            <div className="flex items-start gap-1.5 mt-1.5 text-gray-500 text-sm">
              <MapPin className="w-4 h-4 flex-shrink-0 mt-0.5 text-indigo-500" />
              <span>{parcel.delivery_address}</span>
            </div>
          </div>
          {/* Priority badge */}
          <div className="flex-shrink-0 text-right">
            <div className={cn('px-2 py-0.5 rounded-lg text-xs font-bold capitalize', {
              'bg-red-100 text-red-700': parcel.delivery_priority === 'urgent',
              'bg-orange-100 text-orange-700': parcel.delivery_priority === 'high',
              'bg-blue-100 text-blue-700': parcel.delivery_priority === 'medium',
              'bg-gray-100 text-gray-600': parcel.delivery_priority === 'low',
            })}>
              {parcel.delivery_priority}
            </div>
          </div>
        </div>

        {/* COD / Payment */}
        <div className="flex items-center justify-between py-3 border-t border-dashed border-gray-200 mb-4">
          <div>
            <p className="text-xs text-gray-400 font-medium">
              {parcel.cod_amount > 0 ? 'Collect on Delivery' : 'Prepaid Order'}
            </p>
            <p className="font-mono font-bold text-lg text-gray-900 mt-0.5">
              {parcel.cod_amount > 0 ? `₹${parcel.cod_amount.toLocaleString()}` : '—'}
            </p>
          </div>
          <span className={cn('px-3 py-1.5 rounded-full text-xs font-bold',
            parcel.cod_amount > 0 ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'
          )}>
            {parcel.cod_amount > 0 ? 'COD' : 'PAID'}
          </span>
        </div>

        {/* Instructions */}
        {parcel.delivery_instructions && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl px-3 py-2.5 mb-4 text-xs text-yellow-800">
            <span className="font-semibold">Note: </span>{parcel.delivery_instructions}
          </div>
        )}

        {/* Tracking */}
        <p className="text-xs text-gray-300 font-mono mb-4">{parcel.tracking_number}</p>

        {/* Action buttons */}
        <div className="grid grid-cols-3 gap-2 mb-2">
          <a
            href={navUrl} target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-indigo-50 text-indigo-700 rounded-xl text-xs font-semibold hover:bg-indigo-100 transition-colors">
            <Navigation className="w-3.5 h-3.5" /> Navigate
          </a>
          <a
            href={`tel:${parcel.customer_phone}`}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-gray-50 border border-gray-200 text-gray-600 rounded-xl text-xs font-semibold hover:bg-gray-100 transition-colors">
            <Phone className="w-3.5 h-3.5" /> Call
          </a>
          <button
            onClick={onFail}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-red-50 text-red-500 rounded-xl text-xs font-semibold hover:bg-red-100 transition-colors">
            <XCircle className="w-3.5 h-3.5" /> Failed
          </button>
        </div>

        {/* Primary CTA */}
        {actionButtons.map(btn => (
          <button
            key={btn.status}
            onClick={() => onStatus(btn.status)}
            disabled={pending}
            className={cn(
              'w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm mt-2 transition-all hover:-translate-y-0.5',
              btn.style, pending && 'opacity-60 cursor-not-allowed'
            )}>
            {pending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
            {btn.label}
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Map Panel ─────────────────────────────────────────────────────────────────

function MapPanel({ parcel }: { parcel: any }) {
  const mapRef    = useRef<HTMLDivElement>(null)
  const gmapRef   = useRef<google.maps.Map | null>(null)
  const markerRef = useRef<google.maps.Marker | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    loadMaps().then(() => {
      if (!mapRef.current) return
      const center = parcel.delivery_lat && parcel.delivery_lng
        ? { lat: parcel.delivery_lat, lng: parcel.delivery_lng }
        : { lat: 13.0827, lng: 80.2707 }

      if (!gmapRef.current) {
        gmapRef.current = new google.maps.Map(mapRef.current, {
          center, zoom: 15,
          mapTypeControl: false, streetViewControl: false,
          fullscreenControl: false,
          styles: [{ featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] }],
        })
      } else {
        gmapRef.current.setCenter(center)
      }

      if (markerRef.current) markerRef.current.setMap(null)
      markerRef.current = new google.maps.Marker({
        position: center,
        map: gmapRef.current,
        title: parcel.customer_name,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 12,
          fillColor: '#e11d48',
          fillOpacity: 1,
          strokeColor: '#fff',
          strokeWeight: 2.5,
        },
        label: { text: '📦', fontSize: '14px' },
      })

      // Pulse ring
      new google.maps.Circle({
        center,
        radius: 120,
        map: gmapRef.current,
        fillColor: '#e11d48',
        fillOpacity: 0.12,
        strokeColor: '#e11d48',
        strokeOpacity: 0.4,
        strokeWeight: 1,
      })

      setLoaded(true)
    }).catch(() => setLoaded(true))
  }, [parcel.id, parcel.delivery_lat, parcel.delivery_lng])

  const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(parcel.delivery_address)}&travelmode=driving`

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm text-gray-900">Live Route Map</span>
        </div>
        <span className="flex items-center gap-1.5 text-xs font-bold text-green-600">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />Tracking
        </span>
      </div>

      <div className="relative h-64">
        {!loaded && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-gray-400 bg-gray-50">
            <Loader2 className="w-6 h-6 animate-spin" />
            <p className="text-xs">Loading map…</p>
          </div>
        )}
        <div ref={mapRef} className="w-full h-full" />

        {/* Destination chip overlay */}
        {loaded && (
          <div className="absolute left-3 top-3 bg-white/95 backdrop-blur-sm border border-gray-200 rounded-xl px-3 py-2 shadow-sm max-w-[calc(100%-24px)]">
            <p className="text-xs text-gray-400 font-medium">Delivering to</p>
            <p className="text-sm font-semibold text-gray-900 truncate">{parcel.delivery_address}</p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 px-4 py-3 border-t border-gray-100">
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <span className="w-2 h-2 rounded-full bg-red-500" />Delivery Point
        </div>
        <a href={navUrl} target="_blank" rel="noopener noreferrer"
          className="ml-auto flex items-center gap-1.5 text-xs font-semibold text-indigo-700 border border-gray-200 bg-gray-50 px-3 py-1.5 rounded-lg hover:border-indigo-300 hover:text-indigo-800 transition-colors">
          <Navigation className="w-3.5 h-3.5" /> Open in Maps
        </a>
      </div>
    </div>
  )
}

// ── Next Up Card ──────────────────────────────────────────────────────────────

function NextUpCard({ parcel, stopNum }: { parcel: any; stopNum: number }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 py-3.5">
      <div className="flex items-center gap-1.5 text-xs font-bold text-gray-400 tracking-widest uppercase mb-2.5">
        <Truck className="w-3.5 h-3.5" /> Up Next · Stop {stopNum}
      </div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-gray-900 truncate">{parcel.customer_name}</p>
          <p className="text-sm text-gray-500 mt-0.5 truncate">{parcel.delivery_address}</p>
        </div>
        <span className={cn('text-xs px-2 py-1 rounded-full font-semibold flex-shrink-0', STATUS_PILL[parcel.status])}>
          {STATUS_LABEL[parcel.status]}
        </span>
      </div>
      {parcel.cod_amount > 0 && (
        <p className="text-xs text-amber-600 font-semibold mt-2">COD ₹{parcel.cod_amount}</p>
      )}
    </div>
  )
}

// ── Route Spine ───────────────────────────────────────────────────────────────

function SpineList({ doneToday, active }: { doneToday: any[]; active: any[] }) {
  const allStops = [...doneToday, ...active]
  return (
    <div className="relative pl-1">
      {allStops.map((p, idx) => {
        const isDone   = ['delivered', 'failed'].includes(p.status)
        const isActive = idx === doneToday.length && active.length > 0

        return (
          <div key={p.id} className="grid grid-cols-[32px_1fr] gap-3 pb-2">
            {/* Rail */}
            <div className="flex flex-col items-center">
              <div className={cn(
                'w-7 h-7 rounded-full flex items-center justify-center font-mono font-bold text-xs z-10 border-2',
                isDone
                  ? 'bg-green-500 border-green-500 text-white'
                  : isActive
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-[0_0_0_4px_rgba(99,102,241,0.2)]'
                    : 'bg-white border-gray-200 text-gray-400'
              )}>
                {isDone
                  ? <CheckCircle className="w-3.5 h-3.5" />
                  : idx + 1}
              </div>
              {idx < allStops.length - 1 && (
                <div className={cn('w-0.5 flex-1 my-1 min-h-[16px]',
                  isDone ? 'bg-green-300' : isActive ? 'bg-gradient-to-b from-indigo-400 to-gray-200' : 'bg-gray-200'
                )} />
              )}
            </div>

            {/* Stop card */}
            <div className={cn(
              'rounded-xl border px-3 py-2.5 mb-3 transition-all',
              isDone   ? 'border-gray-100 bg-gray-50' :
              isActive ? 'border-indigo-200 bg-white shadow-md' :
                         'border-gray-100 bg-white shadow-sm'
            )}>
              <div className="flex items-center justify-between gap-2">
                <p className={cn('font-semibold text-sm truncate', isDone ? 'text-gray-400 line-through' : 'text-gray-900')}>
                  {p.customer_name}
                </p>
                <span className={cn('text-xs px-2 py-0.5 rounded-full font-semibold flex-shrink-0', STATUS_PILL[p.status])}>
                  {STATUS_LABEL[p.status]}
                </span>
              </div>
              <div className="flex gap-3 flex-wrap mt-1 text-xs text-gray-400">
                <span className="truncate max-w-[160px]">{p.delivery_address}</span>
                {p.cod_amount > 0 && <span className="font-semibold text-amber-600">COD ₹{p.cod_amount}</span>}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
