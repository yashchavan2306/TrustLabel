import { Outlet } from 'react-router-dom'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'

/**
 * Public website shell rendering SiteHeader, main content area, and SiteFooter.
 * Includes a "Skip to content" link as the first focusable element.
 *
 * @param {{ fullBleed?: boolean }} props
 */
export function SiteLayout({ fullBleed = false }) {
  return (
    <div className="flex min-h-screen flex-col bg-page text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-button focus:bg-indigo focus:px-4 focus:py-2 focus:text-caption focus:font-semibold focus:text-card"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className={
          fullBleed
            ? 'w-full min-w-0 flex-1'
            : 'mx-auto w-full min-w-0 max-w-container flex-1 px-container-x-tablet py-8 desktop:px-container-x desktop:py-10'
        }
      >
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  )
}
