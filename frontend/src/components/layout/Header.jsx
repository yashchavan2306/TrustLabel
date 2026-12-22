import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { LogIn, LogOut, Menu, ScanBarcode, X } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/search', label: 'Search' },
  { to: '/scanner', label: 'Scanner' },
  { to: '/compare', label: 'Compare' },
  { to: '/alternatives', label: 'Alternatives' },
  { to: '/dashboard', label: 'Dashboard' },
]

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { isAuthenticated, isAdmin, user, signOut } = useAuth()

  const linkClass = ({ isActive }) =>
    `inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
      isActive
        ? 'bg-primary text-primary-foreground shadow-xs'
        : 'text-foreground/75 hover:bg-secondary hover:text-foreground'
    }`

  const handleSignOut = async () => {
    setMenuOpen(false)
    await signOut()
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border/90 bg-card/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        <Link
          to="/"
          className="flex min-h-[44px] items-center gap-2.5 text-base font-bold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <ScanBarcode className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>Food Intelligence</span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-1.5 border-l border-border/80 pl-3 md:flex">
          <NavLink to="/history" className={linkClass}>
            History
          </NavLink>
          <NavLink to="/profile" className={linkClass}>
            Profile
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={linkClass}>
              Admin
            </NavLink>
          )}
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleSignOut}
              title={user?.email || 'Sign out'}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          ) : (
            <NavLink to="/login" className={linkClass}>
              <LogIn className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Sign in
            </NavLink>
          )}
        </div>

        <button
          type="button"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border bg-background text-foreground md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="border-t border-border bg-card px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {[
              ...NAV_ITEMS,
              { to: '/history', label: 'History' },
              { to: '/profile', label: 'Profile' },
              ...(isAdmin ? [{ to: '/admin', label: 'Admin' }] : []),
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={linkClass}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-foreground hover:bg-secondary"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            ) : (
              <NavLink
                to="/login"
                className={linkClass}
                onClick={() => setMenuOpen(false)}
              >
                Sign in
              </NavLink>
            )}
          </div>
        </nav>
      )}
    </header>
  )
}
