import { Outlet } from 'react-router-dom'
import { BottomTabBar } from '@/components/layout/BottomTabBar'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'

/**
 * Responsive application shell switching between the top bar (>= 641px) and bottom tab bar (<= 640px).
 * Adds bottom padding below 641px so main content and the footer never hide behind the tab bar.
 *
 * @param {{ fullBleed?: boolean }} props When true, lets child bands span the full viewport width.
 */
export function AppLayout({ fullBleed = false }) {
  return (
    <div className="flex min-h-screen flex-col bg-page pb-tab-bar text-ink tablet:pb-0">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-button focus:bg-indigo focus:px-4 focus:py-2 focus:text-caption focus:font-semibold focus:text-card"
      >
        Skip to main content
      </a>
      <Header />
      <main
        id="main-content"
        tabIndex={-1}
        className={
          fullBleed
            ? 'w-full min-w-0 flex-1'
            : 'mx-auto w-full min-w-0 max-w-container flex-1 px-container-x-tablet py-6 desktop:px-container-x desktop:py-8'
        }
      >
        <Outlet />
      </main>
      <Footer />
      <BottomTabBar />
    </div>
  )
}
