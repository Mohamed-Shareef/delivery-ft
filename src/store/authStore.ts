import { create } from 'zustand'
import type { AuthUser, Role } from '@/types'

interface AuthStore {
  user: AuthUser | null
  access_token: string | null
  isAuthenticated: boolean
  setAuth: (user: AuthUser, access_token: string, refresh_token: string) => void
  clearAuth: () => void
  hasRole: (...roles: Role[]) => boolean
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: (() => {
    try { return JSON.parse(localStorage.getItem('user') || 'null') } catch { return null }
  })(),
  access_token: localStorage.getItem('access_token'),
  isAuthenticated: !!localStorage.getItem('access_token'),

  setAuth: (user, access_token, refresh_token) => {
    localStorage.setItem('access_token', access_token)
    localStorage.setItem('refresh_token', refresh_token)
    localStorage.setItem('user', JSON.stringify(user))
    set({ user, access_token, isAuthenticated: true })
  },

  clearAuth: () => {
    localStorage.clear()
    set({ user: null, access_token: null, isAuthenticated: false })
  },

  hasRole: (...roles) => {
    const user = get().user
    return user ? roles.includes(user.role) : false
  },
}))
