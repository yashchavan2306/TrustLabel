import { Link, NavLink } from 'react-router-dom'
import { ScanLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SITE } from '@/config/site'
import { useAuth } from '@/hooks/useAuth'

const TOP_BAR_LINKS = [
  { to: '/app', label: 'Home', end: true },
  { to: '/compare', label: 'Compare', end: false },
  { to: '/history', label: 'History', end: false },
  { to: '/profile', label: 'Profile', end: false },
]

/**
 * Top navigation bar displayed at 641px and up (hidden at 640px and below).
 * Shows the brand mark, primary links, and Sign in / Sign out action.
 */
export function Header() {
  const { isAuthenticated, user, signOut } = useAuth()

  const navLinkClass = ({ isActive }) =>
    `inline-flex min-h-touch-min items-center rounded-button px-2.5 py-2 text-body transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo ${
      isActive ? 'font-semibold text-indigo' : 'font-medium text-text-2 hover:text-indigo'
    }`

  return (
    <header className="sticky top-0 z-30 hidden border-b border-border bg-card tablet:block">
      <div className="mx-auto flex max-w-container items-center justify-between gap-4 px-container-x-tablet py-[14px] desktop:px-container-x">
        <Link
          to="/"
          className="inline-flex min-h-touch-min items-center gap-2.5 rounded-button font-heading text-[17px] font-semibold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo"
        >
          <span className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-logo bg-indigo text-card">
            <ScanLine className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </span>
          <span>{SITE.name}</span>
        </Link>

        <nav aria-label="Main navigation" className="flex items-center gap-3 desktop:gap-5">
          {TOP_BAR_LINKS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center">
          {isAuthenticated ? (
            <Button
              type="button"
              variant="secondary"
              onClick={signOut}
              title={user?.email || 'Sign out'}
            >
              Sign out
            </Button>
          ) : (
            <Button variant="secondary" asChild>
              <Link to="/sign-in">Sign in</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}
