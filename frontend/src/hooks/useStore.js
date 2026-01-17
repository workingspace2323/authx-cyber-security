import { create } from 'zustand'

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  mfaRequired: false,
  mfaMethod: null,

  setUser: (user) => set({ user }),
  setAuthenticated: (isAuthenticated) => set({ isAuthenticated }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  setMFARequired: (required, method = null) => set({ mfaRequired: required, mfaMethod: method }),
  
  logout: () => set({
    user: null,
    isAuthenticated: false,
    mfaRequired: false,
    mfaMethod: null,
    error: null
  }),

  clearError: () => set({ error: null })
}))

export const useUIStore = create((set) => ({
  sidebarOpen: true,
  theme: localStorage.getItem('theme') || 'light',
  notifications: [],

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setTheme: (theme) => {
    localStorage.setItem('theme', theme)
    set({ theme })
  },

  addNotification: (notification) => set((state) => ({
    notifications: [...state.notifications, { id: Date.now(), ...notification }]
  })),

  removeNotification: (id) => set((state) => ({
    notifications: state.notifications.filter(n => n.id !== id)
  })),

  clearNotifications: () => set({ notifications: [] })
}))

export const useActivityStore = create((set) => ({
  activities: [],
  loading: false,
  error: null,

  setActivities: (activities) => set({ activities }),
  addActivity: (activity) => set((state) => ({
    activities: [activity, ...state.activities]
  })),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error })
}))

export const useSecurityStore = create((set) => ({
  riskScore: 0,
  riskLevel: 'low',
  trustedDevices: [],
  sessions: [],
  mfaEnabled: false,

  setRiskScore: (score) => {
    const level = score < 30 ? 'low' : score < 70 ? 'medium' : 'high'
    set({ riskScore: score, riskLevel: level })
  },
  setTrustedDevices: (devices) => set({ trustedDevices: devices }),
  setSessions: (sessions) => set({ sessions }),
  setMFAEnabled: (enabled) => set({ mfaEnabled: enabled })
}))
