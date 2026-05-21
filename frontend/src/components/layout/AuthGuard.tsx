import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuthStore, useUIStore } from '@/store'
import { connectSocket, useSocketEvents } from '@/services/socket'

// Role-based route protection
const ROLE_ACCESS: Record<string, string[]> = {
  admin:     ['/', '/inventory', '/recipes', '/production', '/packaging', '/sales', '/staff', '/alerts'],
  manager:   ['/', '/inventory', '/recipes', '/production', '/packaging', '/sales', '/alerts'],
  cashier:   ['/', '/sales', '/inventory'],
  warehouse: ['/', '/inventory', '/packaging', '/production', '/alerts'],
}

export const AuthGuard = () => {
  const { isAuthenticated, token, user } = useAuthStore()
  const { isDark } = useUIStore()
  const { setupListeners } = useSocketEvents()
  const location = useLocation()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  useEffect(() => {
    if (isAuthenticated && token) {
      const socket = connectSocket(token)
      setupListeners(socket)
    }
  }, [isAuthenticated, token])

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // ── URL-based access control ──────────────────────────────────────
  const role = user?.role?.toLowerCase() ?? 'admin'
  const allowed = ROLE_ACCESS[role] ?? ROLE_ACCESS.admin
  const currentPath = location.pathname

  // Check exact or prefix match
  const hasAccess = allowed.some((p) =>
    p === '/' ? currentPath === '/' : currentPath.startsWith(p)
  )

  if (!hasAccess) {
    // Redirect to first allowed page for their role
    return <Navigate to={allowed[0] ?? '/'} replace />
  }

  return <Outlet />
}
