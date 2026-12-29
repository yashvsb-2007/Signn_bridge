import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  Camera,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Settings,
  Type,
  X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { SignBridgeLogo } from '../brand/SignBridgeLogo'
import { useAuth } from '../../context/AuthContext'
import { cn } from '../../lib/utils'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/live', label: 'Live Translator', icon: Camera },
  { to: '/text-to-sign', label: 'Text to Sign', icon: Type },
  { to: '/voice-to-text', label: 'Voice to Text', icon: Mic },
  { to: '/dictionary', label: 'Sign Dictionary', icon: BookOpen },
  { to: '/history', label: 'Translation History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
]

interface AppShellProps {
  title: string
  subtitle?: string
  actions?: React.ReactNode
  children: React.ReactNode
}

export function AppShell({ title, subtitle, actions, children }: AppShellProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-100 dark:border-slate-800">
        <NavLink to="/" className="hover:opacity-90 transition-opacity">
          <SignBridgeLogo size="sm" />
        </NavLink>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-3 pt-4 pb-2">
        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Workspace
        </p>
      </div>

      <nav className="flex-1 space-y-1 px-3 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
                isActive
                  ? 'bg-[#4338CA] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-indigo-50/80 dark:hover:bg-slate-800 hover:text-[#4338CA] dark:hover:text-indigo-300'
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={cn('h-[18px] w-[18px] shrink-0', isActive ? 'text-white' : 'text-slate-400 group-hover:text-[#4338CA] dark:group-hover:text-indigo-300')} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-100 dark:border-slate-800 p-3 space-y-2">
        {user ? (
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3 py-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#4338CA] to-[#14B8A6] text-xs font-bold text-white">
              {user.full_name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#0F172A] dark:text-white">{user.full_name}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
            </div>
          </div>
        ) : (
          <NavLink
            to="/login"
            className="flex items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/60 px-3 py-2 text-xs font-semibold text-[#4338CA] dark:text-indigo-300 hover:bg-indigo-100"
          >
            Sign in to save history
          </NavLink>
        )}

        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
        >
          <LogOut className="h-[18px] w-[18px]" />
          <span>{user ? 'Logout' : 'Sign In'}</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="absolute inset-y-0 left-0 w-72 bg-white dark:bg-slate-900 shadow-elevated"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex min-h-[4rem] flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800 glass-surface px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-slate-600 dark:text-slate-300"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-lg sm:text-xl font-bold tracking-tight text-[#0F172A] dark:text-white">
                {title}
              </h1>
              {subtitle && (
                <p className="truncate text-xs sm:text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
              )}
            </div>
          </div>
          {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
