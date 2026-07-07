// ─── Auth ─────────────────────────────────────────────────────────────────────
export type Role = 'super_admin' | 'tenant_admin' | 'branch_manager' | 'dispatcher' | 'driver'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: Role
  tenant_id?: string
  branch_id?: string
}

export interface AuthState {
  user: AuthUser | null
  access_token: string | null
  refresh_token: string | null
  isAuthenticated: boolean
}

// ─── Tenant ───────────────────────────────────────────────────────────────────
export interface Tenant {
  id: string
  company_name: string
  email: string
  phone?: string
  address?: string
  city?: string
  state?: string
  country?: string
  logo_url?: string
  status: 'active' | 'suspended' | 'inactive'
  subscription_plan_id?: string
  created_at: string
}

// ─── Branch ───────────────────────────────────────────────────────────────────
export interface Branch {
  id: string
  tenant_id: string
  name: string
  address?: string
  city?: string
  state?: string
  postal_code?: string
  latitude?: number
  longitude?: number
  phone?: string
  status: 'active' | 'inactive'
  created_at: string
}

// ─── Vehicle ──────────────────────────────────────────────────────────────────
export type VehicleType = 'bike' | 'scooter' | 'van' | 'truck'
export type VehicleStatus = 'available' | 'assigned' | 'maintenance' | 'inactive'

export interface Vehicle {
  id: string
  tenant_id: string
  branch_id?: string
  registration_number: string
  vehicle_type: VehicleType
  make?: string
  model?: string
  color?: string
  capacity_kg: number
  capacity_volume: number
  insurance_expiry?: string
  status: VehicleStatus
  created_at: string
}

// ─── Driver ───────────────────────────────────────────────────────────────────
export type DriverEmploymentStatus = 'active' | 'on_duty' | 'off_duty' | 'on_leave' | 'suspended' | 'end_of_service'
export type DriverCurrentStatus = 'idle' | 'moving' | 'delivering' | 'returning'

export interface Driver {
  id: string
  tenant_id: string
  branch_id?: string
  vehicle_id?: string
  name: string
  email: string
  phone: string
  license_number?: string
  license_expiry?: string
  profile_photo?: string
  employment_status: DriverEmploymentStatus
  current_status: DriverCurrentStatus
  current_lat?: number
  current_lng?: number
  last_seen_at?: string
  is_login_disabled: boolean
  is_archived: boolean
  created_at: string
}

// ─── Customer ─────────────────────────────────────────────────────────────────
export interface Customer {
  id: string
  tenant_id: string
  name: string
  email?: string
  phone: string
  address_line1?: string
  address_line2?: string
  city?: string
  state?: string
  postal_code?: string
  country?: string
  latitude?: number
  longitude?: number
  created_at: string
}

// ─── Sender ───────────────────────────────────────────────────────────────────
export interface Sender {
  id: string
  tenant_id: string
  name: string
  email?: string
  phone: string
  address_line1?: string
  city?: string
  state?: string
  postal_code?: string
  latitude?: number
  longitude?: number
  created_at: string
}

// ─── Parcel ───────────────────────────────────────────────────────────────────
export type ParcelStatus =
  | 'pending' | 'assigned' | 'out_for_delivery'
  | 'arrived' | 'otp_sent' | 'delivered'
  | 'failed' | 'rescheduled' | 'returned'

export type DeliveryPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface Parcel {
  id: string
  tenant_id: string
  branch_id?: string
  sender_id: string
  customer_id: string
  assigned_driver_id?: string
  tracking_number: string
  parcel_type?: string
  weight_kg: number
  delivery_priority: DeliveryPriority
  delivery_instructions?: string
  cod_amount: number
  pickup_address?: string
  delivery_address: string
  delivery_lat?: number
  delivery_lng?: number
  distance_km?: number
  estimated_duration?: number
  status: ParcelStatus
  assignment_type?: 'auto' | 'manual'
  delivery_sequence?: number
  delivered_at?: string
  failed_reason?: string
  attempt_count: number
  created_at: string
  // Joined
  customer?: Customer
  sender?: Sender
  assigned_driver?: Driver
}

// ─── Delivery Confirmation ────────────────────────────────────────────────────
export type OtpStatus = 'pending' | 'sent' | 'verified' | 'expired' | 'locked'
export type ConfirmationStatus = 'pending' | 'otp_sent' | 'otp_verified' | 'delivered' | 'failed'

export interface DeliveryConfirmation {
  id: string
  parcel_id: string
  driver_id: string
  customer_id: string
  otp_status: OtpStatus
  otp_attempt_count: number
  otp_max_attempts: number
  arrived_at?: string
  arrived_lat?: number
  arrived_lng?: number
  delivery_photo?: string
  customer_signature?: string
  status: ConfirmationStatus
  delivered_at?: string
  failed_reason?: string
  attempt_number: number
}

// ─── Live Tracking ────────────────────────────────────────────────────────────
export interface DriverLocation {
  driver_id: string
  driver_name: string
  latitude: number
  longitude: number
  speed_kmh: number
  heading: number
  movement_status: DriverCurrentStatus
  current_parcel_id?: string
  timestamp: string
}

// ─── Dashboard Stats ──────────────────────────────────────────────────────────
export interface DashboardStats {
  total_parcels: number
  delivered_today: number
  pending: number
  out_for_delivery: number
  failed_today: number
  active_drivers: number
  total_drivers: number
  total_branches: number
}

// ─── API Response ─────────────────────────────────────────────────────────────
export interface ApiResponse<T> {
  data: T
  message?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
}
