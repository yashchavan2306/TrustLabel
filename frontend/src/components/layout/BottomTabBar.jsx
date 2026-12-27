import { NavLink } from 'react-router-dom'
import { ArrowLeftRight, House, User } from 'lucide-react'

const MOBILE_TABS = [
  { to: '/app', label: 'Home', icon: House, end: true },
  { to: '/compare', label: 'Compare', icon: ArrowLeftRight, end: false },
  { to: '/profile', label: 'Profile', icon: User, end: false },
]

/**
 * Fixed mobile bottom tab bar displayed at 640px and below (hidden on tablet/desktop).
 * Highlights the active tab with indigo text and an indigo-tint pill behind the icon.
 */
export function BottomTabBar() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-30 h-tab-bar border-t border-border bg-card tablet:hidden"
    >
      <div className="mx-auto grid h-full max-w-container grid-cols-3 items-center px-2">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `inline-flex min-h-touch-min min-w-touch-min flex-col items-center justify-center gap-1 rounded-button px-2 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo ${
                  isActive ? 'font-semibold text-indigo' : 'font-medium text-muted hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`inline-flex items-center justify-center rounded-chip px-4 py-1 transition-colors ${
                      isActive ? 'bg-indigo-tint text-indigo' : 'bg-transparent text-muted'
                    }`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span>{tab.label}</span>
                </>
              )}
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
