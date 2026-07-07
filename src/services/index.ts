import api from './api'
import type { Tenant, Branch, Driver, Vehicle, Customer, Sender, Parcel } from '@/types'

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authService = {
  login: (email: string, password: string, role = 'user') =>
    api.post('/auth/login', { email, password, role }),
  register: (data: { company_name: string; name: string; email: string; password: string; phone?: string }) =>
    api.post('/auth/register', data),
  refresh: (refresh_token: string) =>
    api.post('/auth/refresh', { refresh_token }),
  logout: () =>
    api.post('/auth/logout', {}),
}

// ─── Tenants ──────────────────────────────────────────────────────────────────
export const tenantService = {
  getAll: ()                    => api.get('/tenants'),
  getOne: (id: string)          => api.get(`/tenants/${id}`),
  create: (data: Partial<Tenant>) => api.post('/tenants', data),
  update: (id: string, data: Partial<Tenant>) => api.put(`/tenants/${id}`, data),
  delete: (id: string)          => api.delete(`/tenants/${id}`),
}

// ─── Branches ─────────────────────────────────────────────────────────────────
export const branchService = {
  getAll: ()                      => api.get('/branches'),
  getOne: (id: string)            => api.get(`/branches/${id}`),
  create: (data: Partial<Branch>) => api.post('/branches', data),
  update: (id: string, data: Partial<Branch>) => api.put(`/branches/${id}`, data),
  delete: (id: string)            => api.delete(`/branches/${id}`),
}

// ─── Drivers ──────────────────────────────────────────────────────────────────
export const driverService = {
  getAll: ()                      => api.get('/drivers'),
  getOne: (id: string)            => api.get(`/drivers/${id}`),
  create: (data: Partial<Driver>) => api.post('/drivers', data),
  update: (id: string, data: Partial<Driver>) => api.put(`/drivers/${id}`, data),
  delete: (id: string)            => api.delete(`/drivers/${id}`),
  endOfService: (id: string, data: { reason: string; notes?: string }) =>
    api.post(`/drivers/${id}/end-of-service`, data),
  suspend: (id: string)           => api.post(`/drivers/${id}/suspend`, {}),
  reactivate: (id: string)        => api.post(`/drivers/${id}/reactivate`, {}),
}

// ─── Vehicles ─────────────────────────────────────────────────────────────────
export const vehicleService = {
  getAll: ()                        => api.get('/vehicles'),
  getOne: (id: string)              => api.get(`/vehicles/${id}`),
  create: (data: Partial<Vehicle>)  => api.post('/vehicles', data),
  update: (id: string, data: Partial<Vehicle>) => api.put(`/vehicles/${id}`, data),
  delete: (id: string)              => api.delete(`/vehicles/${id}`),
}

// ─── Customers ────────────────────────────────────────────────────────────────
export const customerService = {
  getAll: ()                          => api.get('/customers'),
  getOne: (id: string)                => api.get(`/customers/${id}`),
  create: (data: Partial<Customer>)   => api.post('/customers', data),
  update: (id: string, data: Partial<Customer>) => api.put(`/customers/${id}`, data),
  delete: (id: string)                => api.delete(`/customers/${id}`),
}

// ─── Senders ──────────────────────────────────────────────────────────────────
export const senderService = {
  getAll: ()                        => api.get('/senders'),
  getOne: (id: string)              => api.get(`/senders/${id}`),
  create: (data: Partial<Sender>)   => api.post('/senders', data),
  update: (id: string, data: Partial<Sender>) => api.put(`/senders/${id}`, data),
}

// ─── Parcels ──────────────────────────────────────────────────────────────────
export const parcelService = {
  getAll: (params?: Record<string, string>) => api.get('/parcels', { params }),
  getOne: (id: string)              => api.get(`/parcels/${id}`),
  getByTracking: (tracking: string) => api.get(`/parcels/track/${tracking}`),
  create: (data: Partial<Parcel>)   => api.post('/parcels', data),
  update: (id: string, data: Partial<Parcel>) => api.put(`/parcels/${id}`, data),
  autoAssign: ()                    => api.post('/parcels/auto-assign', {}),
  manualAssign: (parcelId: string, driverId: string) =>
    api.post(`/parcels/${parcelId}/assign`, { driver_id: driverId }),
}

// ─── Delivery ─────────────────────────────────────────────────────────────────
export const deliveryService = {
  arrived: (parcelId: string, lat: number, lng: number) =>
    api.post('/delivery/arrived', { parcel_id: parcelId, driver_lat: lat, driver_lng: lng }),
  generateOtp: (parcelId: string) =>
    api.post('/delivery/otp/generate', { parcel_id: parcelId }),
  verifyOtp: (parcelId: string, otp: string) =>
    api.post('/delivery/otp/verify', { parcel_id: parcelId, otp }),
  resendOtp: (parcelId: string) =>
    api.post('/delivery/otp/resend', { parcel_id: parcelId }),
  complete: (parcelId: string, data: { delivery_photo?: string; customer_signature?: string }) =>
    api.post('/delivery/complete', { parcel_id: parcelId, ...data }),
  failed: (parcelId: string, reason: string, photo?: string) =>
    api.post('/delivery/failed', { parcel_id: parcelId, reason, failed_photo: photo }),
}

// ─── Tracking ─────────────────────────────────────────────────────────────────
export const trackingService = {
  getLiveDrivers: ()              => api.get('/tracking/drivers/live'),
  getDriverRoute: (driverId: string, date?: string) =>
    api.get(`/tracking/driver/${driverId}/route`, { params: { date } }),
  updateLocation: (data: { latitude: number; longitude: number; speed: number; heading: number }) =>
    api.post('/tracking/location/update', data),
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export const dashboardService = {
  getStats: () => api.get('/dashboard/stats'),
}

// ─── Reports ──────────────────────────────────────────────────────────────────
export const reportsService = {
  getSummary:      (dateFrom?: string, dateTo?: string) =>
    api.get('/reports/summary', { params: { date_from: dateFrom, date_to: dateTo } }),
  getDriverReport: (dateFrom?: string, dateTo?: string) =>
    api.get('/reports/drivers', { params: { date_from: dateFrom, date_to: dateTo } }),
  getBranchReport: (dateFrom?: string, dateTo?: string) =>
    api.get('/reports/branches', { params: { date_from: dateFrom, date_to: dateTo } }),
  getDailyTrend:   (dateFrom?: string, dateTo?: string) =>
    api.get('/reports/trend', { params: { date_from: dateFrom, date_to: dateTo } }),
}
