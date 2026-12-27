import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, ScanLine, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SITE } from '@/config/site'

const SITE_NAV_LINKS = [
  { to: '/rating', label: 'Rating' },
  { to: '/faqs', label: 'FAQs' },
  { to: '/blogs', label: 'Blogs' },
  { to: '/feedback', label: 'Feedback' },
  { to: '/contact', label: 'Contact' },
]

/**
 * Public marketing site header matching DESIGN.md tokens.
 * Collapses into an accessible drawer/panel at 860px and below with Escape, focus, and scroll lock.
 */
export function SiteHeader() {
  const location = useLocation()
  const [openForPath, setOpenForPath] = useState(null)
  const menuOpen = openForPath === location.pathname

  const menuButtonRef = useRef(null)
  const firstMenuLinkRef = useRef(null)
  const wasOpenRef = useRef(false)

  const desktopLinkClass = ({ isActive }) =>
    `inline-flex min-h-touch-min items-center border-b-2 px-1 py-2 text-body transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo ${
      isActive
        ? 'border-indigo font-semibold text-indigo'
        : 'border-transparent font-medium text-text-2 hover:text-indigo'
    }`

  const mobileLinkClass = ({ isActive }) =>
    `inline-flex min-h-touch-min w-full items-center rounded-button px-3 py-2 text-body transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo ${
      isActive
        ? 'bg-indigo-tint font-semibold text-indigo'
        : 'font-medium text-text-2 hover:bg-page hover:text-indigo'
    }`

  const closeMenuAndReturnFocus = () => {
    setOpenForPath(null)
  }

  useEffect(() => {
    if (!menuOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false
        menuButtonRef.current?.focus?.()
      }
      return undefined
    }

    wasOpenRef.current = true
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    firstMenuLinkRef.current?.focus?.()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpenForPath(null)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [menuOpen])

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card">
      <div className="mx-auto flex max-w-container items-center justify-between gap-4 px-container-x-tablet py-[12px] desktop:px-container-x desktop:py-[14px]">
        <Link
          to="/"
          className="inline-flex min-h-touch-min items-center gap-2.5 rounded-button font-heading text-[17px] font-semibold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo"
        >
          <span className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-logo bg-indigo text-card">
            <ScanLine className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </span>
          <span>{SITE.name}</span>
        </Link>

        <nav aria-label="Site navigation" className="hidden items-center gap-6 desktop:flex">
          {SITE_NAV_LINKS.map((item) => (
            <NavLink key={item.to} to={item.to} className={desktopLinkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 desktop:flex">
          <Button variant="secondary" asChild>
            <Link to="/sign-in">Sign in</Link>
          </Button>
          <Button variant="primary" asChild>
            <Link to="/app">Open the app</Link>
          </Button>
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          className="inline-flex min-h-touch-min min-w-touch-min items-center justify-center rounded-button border border-border bg-card text-ink hover:bg-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo desktop:hidden"
          aria-expanded={menuOpen}
          aria-controls="site-mobile-menu"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() =>
            setOpenForPath((prev) => (prev === location.pathname ? null : location.pathname))
          }
        >
          {menuOpen ? (
            <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          )}
        </button>
      </div>

      {menuOpen && (
        <div
          id="site-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation menu"
          className="border-t border-border bg-card px-container-x-tablet py-4 desktop:hidden"
        >
          <nav aria-label="Mobile site navigation" className="flex flex-col gap-1">
            {SITE_NAV_LINKS.map((item, index) => (
              <NavLink
                key={item.to}
                ref={index === 0 ? firstMenuLinkRef : undefined}
                to={item.to}
                className={mobileLinkClass}
                onClick={closeMenuAndReturnFocus}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2.5 border-t border-divider pt-4">
            <Button variant="secondary" asChild className="w-full">
              <Link to="/sign-in" onClick={closeMenuAndReturnFocus}>
                Sign in
              </Link>
            </Button>
            <Button variant="primary" asChild className="w-full">
              <Link to="/app" onClick={closeMenuAndReturnFocus}>
                Open the app
              </Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}
