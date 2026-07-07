import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

export function formatDateTime(date: string | Date) {
  return new Date(date).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR',
  }).format(amount)
}

export const STATUS_COLORS: Record<string, string> = {
  pending:          'bg-yellow-100 text-yellow-800',
  assigned:         'bg-blue-100 text-blue-800',
  out_for_delivery: 'bg-purple-100 text-purple-800',
  arrived:          'bg-orange-100 text-orange-800',
  otp_sent:         'bg-cyan-100 text-cyan-800',
  delivered:        'bg-green-100 text-green-800',
  failed:           'bg-red-100 text-red-800',
  rescheduled:      'bg-gray-100 text-gray-800',
  returned:         'bg-pink-100 text-pink-800',
  active:           'bg-green-100 text-green-800',
  on_duty:          'bg-blue-100 text-blue-800',
  off_duty:         'bg-gray-100 text-gray-800',
  on_leave:         'bg-yellow-100 text-yellow-800',
  suspended:        'bg-red-100 text-red-800',
  end_of_service:   'bg-gray-200 text-gray-600',
}

export const PRIORITY_COLORS: Record<string, string> = {
  low:    'bg-gray-100 text-gray-700',
  medium: 'bg-blue-100 text-blue-700',
  high:   'bg-orange-100 text-orange-700',
  urgent: 'bg-red-100 text-red-700',
}
