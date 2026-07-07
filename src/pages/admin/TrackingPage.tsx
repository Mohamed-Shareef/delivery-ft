import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Loader } from '@googlemaps/js-api-loader'
import { Truck, Phone, Navigation, RefreshCw, Loader2, MapPin } from 'lucide-react'
import { cn, STATUS_COLORS } from '@/utils'
import { trackingService } from '@/services'

const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string

// Chennai default center
const DEFAULT_CENTER = { lat: 13.0827, lng: 80.2707 }

export default function TrackingPage() {
  const mapRef       = useRef<HTMLDivElement>(null)
  const gmap         = useRef<google.maps.Map | null>(null)
  const markers      = useRef<Record<string, google.maps.Marker>>({})
  const mapsLoaded   = useRef(false)

  const [selected, setSelected] = useState<string | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const [mapError, setMapError] = useState('')

  const { data: drivers = [], dataUpdatedAt, refetch, isLoading } = useQuery({
    queryKey: ['live-drivers'],
    queryFn: () => trackingService.getLiveDrivers().then(r => r.data),
    refetchInterval: 15000,
  })

  // ── Load Google Maps once ─────────────────────────────────────────────────
  useEffect(() => {
    if (mapsLoaded.current) return
    mapsLoaded.current = true

    if (!MAPS_KEY) {
      setMapError('VITE_GOOGLE_MAPS_API_KEY is not set in .env')
      return
    }

    const loader = new Loader({
      apiKey: MAPS_KEY,
      version: 'weekly',
      libraries: ['places'],
    })

    loader.load().then(() => {
      if (!mapRef.current) return
      gmap.current = new google.maps.Map(mapRef.current, {
        center: DEFAULT_CENTER,
        zoom: 12,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        styles: [
          { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
        ],
      })
      setMapReady(true)
    }).catch(() => setMapError('Failed to load Google Maps'))
  }, [])

  // ── Update markers whenever driver data refreshes ─────────────────────────
  useEffect(() => {
    if (!mapReady || !gmap.current) return

    const activeIds = new Set<string>()

    drivers.forEach((d: any) => {
      if (!d.current_lat || !d.current_lng) return
      activeIds.add(d.id)

      const pos = { lat: d.current_lat, lng: d.current_lng }
      const isOnDuty = d.employment_status === 'on_duty'

      if (markers.current[d.id]) {
        markers.current[d.id].setPosition(pos)
        ;(markers.current[d.id] as any)._driverData = d
      } else {
        const marker = new google.maps.Marker({
          position: pos,
          map: gmap.current!,
          title: d.name,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 12,
            fillColor: isOnDuty ? '#2563eb' : '#6b7280',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2.5,
          },
          label: {
            text: d.name.charAt(0),
            color: '#ffffff',
            fontSize: '12px',
            fontWeight: 'bold',
          },
        })
        marker.addListener('click', () => setSelected(d.id))
        ;(marker as any)._driverData = d
        markers.current[d.id] = marker
      }
    })

    // Remove markers for drivers no longer in the list
    Object.keys(markers.current).forEach(id => {
      if (!activeIds.has(id)) {
        markers.current[id].setMap(null)
        delete markers.current[id]
      }
    })
  }, [drivers, mapReady])

  const selectedDriver = drivers.find((d: any) => d.id === selected)
  const onDutyCount = drivers.filter((d: any) => d.employment_status === 'on_duty').length

  const panToDriver = (d: any) => {
    if (d.current_lat && d.current_lng && gmap.current) {
      gmap.current.panTo({ lat: d.current_lat, lng: d.current_lng })
      gmap.current.setZoom(15)
    }
    setSelected(d.id)
  }

  return (
    <div className="space-y-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Live Tracking</h1>
          <p className="text-gray-500 text-sm mt-1">
            {isLoading
              ? 'Loading…'
              : `Updated ${new Date(dataUpdatedAt).toLocaleTimeString()} · ${onDutyCount} drivers on duty`}
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-600 rounded-lg text-sm hover:bg-gray-50">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      <div className="flex gap-4 h-[calc(100vh-220px)]">
        {/* Driver List */}
        <div className="w-72 flex-shrink-0 overflow-y-auto space-y-2">
          {isLoading && (
            <div className="flex justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
            </div>
          )}
          {!isLoading && drivers.length === 0 && (
            <div className="text-center py-8 text-gray-400 text-sm">No drivers found</div>
          )}
          {drivers.map((d: any) => (
            <button
              key={d.id}
              onClick={() => panToDriver(d)}
              className={cn(
                'w-full text-left p-3 rounded-xl border transition-all',
                selected === d.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-100 bg-white hover:border-gray-200 hover:shadow-sm'
              )}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className={cn(
                    'w-2 h-2 rounded-full flex-shrink-0',
                    d.employment_status === 'on_duty' ? 'bg-green-500 animate-pulse' : 'bg-gray-300'
                  )} />
                  <span className="font-medium text-sm text-gray-900 truncate">{d.name}</span>
                </div>
                {d.current_lat ? (
                  <MapPin className="w-3 h-3 text-blue-400 flex-shrink-0" />
                ) : (
                  <span className="text-xs text-gray-300">offline</span>
                )}
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>📦 {d.total_today ?? 0} today</span>
                <span>✅ {d.delivered_today ?? 0} done</span>
              </div>
              <div className="mt-1.5">
                <span className={cn('text-xs px-2 py-0.5 rounded-full', STATUS_COLORS[d.employment_status] || 'bg-gray-100 text-gray-600')}>
                  {d.employment_status?.replace(/_/g, ' ')}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Map */}
        <div className="flex-1 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden relative">
          {mapError ? (
            <div className="w-full h-full flex flex-col items-center justify-center text-center p-8 bg-gray-50">
              <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
                <Truck className="w-8 h-8 text-yellow-600" />
              </div>
              <p className="text-gray-700 font-medium mb-2">Map unavailable</p>
              <p className="text-gray-400 text-sm">{mapError}</p>
            </div>
          ) : (
            <>
              <div ref={mapRef} className="w-full h-full" />

              {!mapReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                </div>
              )}

              {/* Driver detail overlay */}
              {selectedDriver && (
                <DriverPanel driver={selectedDriver} onClose={() => setSelected(null)} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function DriverPanel({ driver, onClose }: { driver: any; onClose: () => void }) {
  const pending = (driver.total_today ?? 0) - (driver.delivered_today ?? 0)

  return (
    <div className="absolute bottom-4 right-4 bg-white rounded-xl shadow-lg border border-gray-100 p-4 w-64">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
            {driver.name.charAt(0)}
          </div>
          <div>
            <p className="font-semibold text-sm text-gray-900">{driver.name}</p>
            <span className={cn('text-xs px-2 py-0.5 rounded-full', STATUS_COLORS[driver.employment_status] || 'bg-gray-100 text-gray-600')}>
              {driver.employment_status?.replace(/_/g, ' ')}
            </span>
          </div>
        </div>
        <button onClick={onClose} className="text-gray-300 hover:text-gray-500 text-lg leading-none">&times;</button>
      </div>

      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between text-gray-600">
          <span>Phone</span>
          <span className="font-medium">{driver.phone}</span>
        </div>
        <div className="flex justify-between text-gray-600">
          <span>Today's Parcels</span>
          <span className="font-medium">{driver.total_today ?? 0}</span>
        </div>
        <div className="flex justify-between text-gray-600">
          <span>Delivered</span>
          <span className="font-medium text-green-600">{driver.delivered_today ?? 0}</span>
        </div>
        <div className="flex justify-between text-gray-600">
          <span>Pending</span>
          <span className="font-medium text-orange-500">{pending}</span>
        </div>
        {driver.current_lat && (
          <div className="flex justify-between text-gray-600">
            <span>Location</span>
            <span className="font-mono text-xs text-blue-600">
              {driver.current_lat.toFixed(4)}, {driver.current_lng.toFixed(4)}
            </span>
          </div>
        )}
        {driver.last_seen_at && (
          <div className="flex justify-between text-gray-600">
            <span>Last seen</span>
            <span className="text-xs">{new Date(driver.last_seen_at).toLocaleTimeString()}</span>
          </div>
        )}
      </div>

      <div className="flex gap-2 mt-3">
        {driver.current_lat && (
          <a
            href={`https://www.google.com/maps?q=${driver.current_lat},${driver.current_lng}`}
            target="_blank" rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-medium hover:bg-blue-100">
            <Navigation className="w-3 h-3" /> Route
          </a>
        )}
        <a
          href={`tel:${driver.phone}`}
          className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 bg-green-50 text-green-600 rounded-lg text-xs font-medium hover:bg-green-100">
          <Phone className="w-3 h-3" /> Call
        </a>
      </div>
    </div>
  )
}
