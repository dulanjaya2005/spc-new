import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, Package, FlaskConical, Factory,
  Box, Bell, LogOut, Moon, Sun, ChevronLeft,
  Zap, ShoppingCart, Users
} from 'lucide-react'
import { useAuthStore, useUIStore, useAlertsStore } from '@/store'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/',           icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/inventory',  icon: Package,         label: 'Inventory' },
  { to: '/recipes',    icon: FlaskConical,    label: 'Recipes' },
  { to: '/production', icon: Factory,         label: 'Production' },
  { to: '/packaging',  icon: Box,             label: 'Packaging' },
  { to: '/sales',      icon: ShoppingCart,    label: 'Sales' },
  { to: '/staff',      icon: Users,           label: 'Staff' },
  { to: '/alerts',     icon: Bell,            label: 'Alerts' },
]

// Role-based page access
const ROLE_ACCESS: Record<string, string[]> = {
  admin:     ['/', '/inventory', '/recipes', '/production', '/packaging', '/sales', '/staff', '/alerts'],
  manager:   ['/', '/inventory', '/recipes', '/production', '/packaging', '/sales', '/alerts'],
  cashier:   ['/', '/sales', '/inventory'],
  warehouse: ['/', '/inventory', '/packaging', '/production', '/alerts'],
}

export const Sidebar = () => {
  const { user, logout } = useAuthStore()
  const { isDark, sidebarCollapsed, toggleDark, toggleSidebar } = useUIStore()
  const { unreadCount } = useAlertsStore()
  const navigate = useNavigate()

  const userRole = user?.role?.toLowerCase() ?? 'admin'
  const allowedPaths = ROLE_ACCESS[userRole] ?? ROLE_ACCESS.admin

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <motion.aside
      animate={{ width: sidebarCollapsed ? 72 : 240 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="relative flex flex-col h-screen overflow-hidden border-r bg-card border-border/60 shrink-0"
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-border/60">
        <div className="flex items-center justify-center shadow-lg w-9 h-9 rounded-xl bg-primary shadow-primary/30 shrink-0">
          <Zap className="w-5 h-5 text-primary-foreground" />
        </div>
        {!sidebarCollapsed && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
            <p className="text-base font-bold leading-none font-display">ManuFlow</p>
            <p className="text-xs text-muted-foreground mt-0.5">Production OS</p>
          </motion.div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-2 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.filter((item) => allowedPaths.includes(item.to)).map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn('sidebar-item group', isActive ? 'sidebar-item-active' : 'sidebar-item-inactive')
            }
          >
            {({ isActive }) => (
              <>
                <div className="relative shrink-0">
                  <Icon className="w-5 h-5" />
                  {label === 'Alerts' && unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </div>
                {!sidebarCollapsed && (
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm truncate">
                    {label}
                  </motion.span>
                )}
                {isActive && !sidebarCollapsed && (
                  <motion.div layoutId="activeIndicator" className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-foreground/60" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-2 py-3 space-y-1 border-t border-border/60">
        <button onClick={toggleDark} className={cn('sidebar-item w-full sidebar-item-inactive')}>
          {isDark ? <Sun className="w-5 h-5 shrink-0" /> : <Moon className="w-5 h-5 shrink-0" />}
          {!sidebarCollapsed && <span className="text-sm">{isDark ? 'Light mode' : 'Dark mode'}</span>}
        </button>

        {/* Role badge */}
        {!sidebarCollapsed && user && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50">
            <div className="flex items-center justify-center rounded-full w-7 h-7 bg-primary/20 shrink-0">
              <span className="text-xs font-bold text-primary">{user.name?.charAt(0)?.toUpperCase() ?? 'U'}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold truncate">{user.name}</p>
              <p className="text-[11px] text-muted-foreground capitalize truncate">{user.role}</p>
            </div>
          </div>
        )}

        <button onClick={handleLogout} className={cn('sidebar-item w-full text-destructive hover:bg-destructive/10')}>
          <LogOut className="w-5 h-5 shrink-0" />
          {!sidebarCollapsed && <span className="text-sm">Logout</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={toggleSidebar}
        className="absolute z-10 flex items-center justify-center w-6 h-6 transition-colors border rounded-full shadow-sm top-5 -right-3 border-border bg-card hover:bg-muted"
      >
        <ChevronLeft className={cn('w-3 h-3 transition-transform duration-300', sidebarCollapsed && 'rotate-180')} />
      </button>
    </motion.aside>
  )
}

export const TopBar = ({ title, subtitle }: { title: string; subtitle?: string }) => {
  return (
    <header className="sticky top-0 z-20 flex items-center gap-4 px-6 py-4 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div>
        <h1 className="text-xl font-bold leading-none font-display">{title}</h1>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
    </header>
  )
}
