import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User, InventoryItem, AlertsData } from '@/types'
import axiosInstance from '@/api/axiosInstance'

// ─── AUTH STORE ──────────────────────────────────────────────────────
interface AuthStore {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  login: (user: User, token: string) => void
  logout: () => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      login: (user, token) => {
        localStorage.setItem('manuflow_token', token)
        axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${token}`
        set({ user, token, isAuthenticated: true })
      },
      logout: () => {
        localStorage.removeItem('manuflow_token')
        localStorage.removeItem('manuflow_user')
        delete axiosInstance.defaults.headers.common['Authorization']
        set({ user: null, token: null, isAuthenticated: false })
      },
    }),
    {
      name: 'manuflow_auth',
      partialize: (state) => ({ user: state.user, token: state.token, isAuthenticated: state.isAuthenticated }),
    }
  )
)

// ─── INVENTORY STORE ─────────────────────────────────────────────────
interface InventoryStore {
  items: InventoryItem[]
  filter: string
  typeFilter: string
  setItems: (items: InventoryItem[]) => void
  setFilter: (filter: string) => void
  setTypeFilter: (type: string) => void
  addItem: (item: InventoryItem) => void
  updateItem: (id: string, item: Partial<InventoryItem>) => void
}

export const useInventoryStore = create<InventoryStore>((set) => ({
  items: [],
  filter: '',
  typeFilter: 'ALL',
  setItems: (items) => set({ items }),
  setFilter: (filter) => set({ filter }),
  setTypeFilter: (typeFilter) => set({ typeFilter }),
  addItem: (item) => set((state) => ({ items: [item, ...state.items] })),
  updateItem: (id, updatedItem) =>
    set((state) => ({
      items: state.items.map((i) => (i._id === id ? { ...i, ...updatedItem } : i)),
    })),
}))

// ─── ALERTS STORE ────────────────────────────────────────────────────
interface AlertsStore {
  alerts: AlertsData | null
  unreadCount: number
  setAlerts: (alerts: AlertsData) => void
  clearUnread: () => void
}

export const useAlertsStore = create<AlertsStore>((set) => ({
  alerts: null,
  unreadCount: 0,
  setAlerts: (alerts) => {
    const count =
      alerts.lowRawMaterials.length +
      alerts.lowFinishedProducts.length +
      alerts.lowPackaging.length
    set({ alerts, unreadCount: count })
  },
  clearUnread: () => set({ unreadCount: 0 }),
}))

// ─── UI STORE ────────────────────────────────────────────────────────
interface UIStore {
  isDark: boolean
  sidebarCollapsed: boolean
  toggleDark: () => void
  toggleSidebar: () => void
}

export const useUIStore = create<UIStore>()(
  persist(
    (set) => ({
      isDark: true,
      sidebarCollapsed: false,
      toggleDark: () =>
        set((state) => {
          const next = !state.isDark
          document.documentElement.classList.toggle('dark', next)
          return { isDark: next }
        }),
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
    }),
    { name: 'manuflow_ui' }
  )
)
