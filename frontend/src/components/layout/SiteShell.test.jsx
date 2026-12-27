import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SITE } from '@/config/site'
import { AuthProvider } from '@/context/AuthContext'
import { AppRoutes } from '@/routes/AppRoutes'
import { apiClient } from '@/services/api'

function renderFullRoutes(initialPath) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Public Site Shell (SiteLayout, SiteHeader, SiteFooter, Meta & Scroll)', () => {
  const originalScrollTo = window.scrollTo

  beforeEach(() => {
    vi.restoreAllMocks()
    window.scrollTo = vi.fn()
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        status: 'ok',
        app_env: 'test',
        version: '0.1.0',
        databases: { mongodb: 'ok', postgres: 'ok' },
      },
    })
  })

  afterEach(() => {
    document.body.style.overflow = ''
    window.scrollTo = originalScrollTo
  })

  it('renders public routes inside SiteLayout with Skip link first, h1, document.title, and meta description', async () => {
    const publicRoutes = [
      { path: '/', titlePrefix: 'Home' },
      { path: '/rating', titlePrefix: 'Rating' },
      { path: '/faqs', titlePrefix: 'FAQs' },
      { path: '/blogs', titlePrefix: 'Blogs' },
      { path: '/blogs/allergen-labels', titlePrefix: 'Allergen Labels' },
      { path: '/feedback', titlePrefix: 'Feedback' },
      { path: '/contact', titlePrefix: 'Contact' },
      { path: '/sign-in', titlePrefix: 'Sign in' },
      { path: '/privacy', titlePrefix: 'Privacy policy' },
      { path: '/terms', titlePrefix: 'Terms' },
      { path: '/data-sources', titlePrefix: 'Data sources' },
      { path: '/does-not-exist-anywhere', titlePrefix: 'Page not found' },
    ]

    for (const entry of publicRoutes) {
      const rendered = renderFullRoutes(entry.path)
      expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()

      const firstLink = rendered.container.querySelector('a')
      expect(firstLink).toHaveTextContent('Skip to content')
      expect(firstLink).toHaveAttribute('href', '#main-content')

      expect(screen.getByRole('navigation', { name: 'Site navigation' })).toBeInTheDocument()
      expect(
        screen.queryByRole('navigation', { name: 'Mobile navigation' }),
      ).not.toBeInTheDocument()
      expect(document.title).toBe(`${entry.titlePrefix} | ${SITE.name}`)
      const meta = document.querySelector('meta[name="description"]')
      expect(meta?.getAttribute('content')).toBeTruthy()
      rendered.unmount()
    }
  })

  it('renders AppLayout on /app and keeps public links distinct from app links', async () => {
    renderFullRoutes('/app')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Know what is on the label' }),
    ).toBeInTheDocument()
    const topNav = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(within(topNav).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/app')
    expect(screen.getByRole('navigation', { name: 'Mobile navigation' })).toBeInTheDocument()
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('handles SiteHeader responsive menu drawer open, focus management, scroll lock, Escape, and route close', async () => {
    const user = userEvent.setup()
    renderFullRoutes('/rating')

    const desktopNav = screen.getByRole('navigation', { name: 'Site navigation' })
    const activeRatingLink = within(desktopNav).getByRole('link', { name: 'Rating' })
    expect(activeRatingLink.className).toContain('border-indigo')
    expect(activeRatingLink.className).toContain('text-indigo')
    expect(activeRatingLink.className).toContain('font-semibold')

    const menuButton = screen.getByRole('button', { name: 'Open navigation menu' })
    expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    expect(menuButton).toHaveAttribute('aria-controls', 'site-mobile-menu')

    await user.click(menuButton)
    expect(menuButton).toHaveAttribute('aria-expanded', 'true')
    expect(document.body.style.overflow).toBe('hidden')

    const drawer = screen.getByRole('dialog', { name: 'Site navigation menu' })
    const mobileNav = within(drawer).getByRole('navigation', { name: 'Mobile site navigation' })
    const firstMobileLink = within(mobileNav).getByRole('link', { name: 'Rating' })
    expect(firstMobileLink).toHaveFocus()
    expect(within(drawer).getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/sign-in',
    )
    expect(within(drawer).getByRole('link', { name: 'Open the app' })).toHaveAttribute(
      'href',
      '/app',
    )

    await user.keyboard('{Escape}')
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Site navigation menu' })).not.toBeInTheDocument()
    })
    expect(document.body.style.overflow).toBe('')
    expect(menuButton).toHaveFocus()

    await user.click(menuButton)
    await user.click(within(screen.getByRole('dialog')).getByRole('link', { name: 'FAQs' }))
    expect(screen.queryByRole('dialog', { name: 'Site navigation menu' })).not.toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: 'Frequently asked questions' }),
    ).toBeInTheDocument()
  })

  it('renders SiteFooter columns, optional contact details only when set, attribution, limitations, and Back to top', async () => {
    const user = userEvent.setup()
    const defaultFooter = renderFullRoutes('/')
    const footer = defaultFooter.container.querySelector('footer')
    expect(footer).not.toBeNull()
    expect(footer.className).toContain('bg-ink')

    expect(within(footer).getByRole('heading', { name: 'Explore' })).toBeInTheDocument()
    expect(within(footer).getByRole('heading', { name: 'Support' })).toBeInTheDocument()
    expect(within(footer).getByRole('heading', { name: 'Get started' })).toBeInTheDocument()
    expect(within(footer).getByText(SITE.tagline)).toBeInTheDocument()
    expect(within(footer).getByText(SITE.description)).toBeInTheDocument()

    const currentYear = new Date().getFullYear()
    expect(within(footer).getByText(`© ${currentYear} ${SITE.name}`)).toBeInTheDocument()
    expect(within(footer).getByRole('link', { name: SITE.dataSource.name })).toHaveAttribute(
      'href',
      SITE.dataSource.url,
    )
    expect(
      within(footer).getByText(
        'Information from label data. Not medical advice or a safety guarantee. Missing data is not zero.',
      ),
    ).toBeInTheDocument()

    expect(footer.querySelector('a[href^="mailto:"]')).toBeNull()
    expect(footer.querySelector('a[href^="tel:"]')).toBeNull()

    await user.click(within(footer).getByRole('button', { name: 'Back to top' }))
    expect(window.scrollTo).toHaveBeenCalled()
    defaultFooter.unmount()

    render(
      <MemoryRouter>
        <SiteFooter
          site={{
            ...SITE,
            contactEmail: 'hello@foodintel.example',
            phone: '+1-555-0100',
            social: { github: 'https://github.com/example/foodintel' },
          }}
        />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'hello@foodintel.example' })).toHaveAttribute(
      'href',
      'mailto:hello@foodintel.example',
    )
    expect(screen.getByRole('link', { name: '+1-555-0100' })).toHaveAttribute(
      'href',
      'tel:+1-555-0100',
    )
    expect(screen.getByRole('link', { name: 'github' })).toHaveAttribute(
      'href',
      'https://github.com/example/foodintel',
    )
  })
})
