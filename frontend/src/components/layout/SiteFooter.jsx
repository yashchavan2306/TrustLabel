import { Link } from 'react-router-dom'
import { Globe, Mail, Phone, ScanLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SITE } from '@/config/site'

const EXPLORE_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/rating', label: 'Rating' },
  { to: '/faqs', label: 'FAQs' },
  { to: '/blogs', label: 'Blogs' },
]

const SUPPORT_LINKS = [
  { to: '/feedback', label: 'Feedback' },
  { to: '/contact', label: 'Contact' },
  { to: '/privacy', label: 'Privacy policy' },
  { to: '/terms', label: 'Terms' },
  { to: '/data-sources', label: 'Data sources' },
]

const GET_STARTED_LINKS = [
  { to: '/app', label: 'Open the app' },
  { to: '/sign-in', label: 'Sign in' },
]

/**
 * Public marketing site footer on the ink (navy) background.
 * Renders contact info and social links only when populated in SITE.
 *
 * @param {{ site?: typeof SITE }} props
 */
export function SiteFooter({ site = SITE }) {
  const currentYear = new Date().getFullYear()
  const socialEntries = Object.entries(site?.social || {}).filter(([, url]) => Boolean(url))
  const hasContactDetails = Boolean(site?.contactEmail || site?.phone || socialEntries.length > 0)

  const handleBackToTop = () => {
    if (typeof window.scrollTo !== 'function') return
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    try {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' })
    } catch {
      window.scrollTo(0, 0)
    }
  }

  return (
    <footer className="mt-auto bg-ink pt-[56px] pb-[24px] text-card">
      <div className="mx-auto max-w-container px-container-x-tablet desktop:px-container-x">
        <div className="grid grid-cols-1 gap-8 desktop:grid-cols-[1.35fr_1fr_1fr_1fr]">
          <div className="space-y-3">
            <Link
              to="/"
              className="inline-flex min-h-touch-min items-center gap-2.5 rounded-button font-heading text-[17px] font-semibold tracking-tight text-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo"
            >
              <span className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-logo bg-indigo text-card">
                <ScanLine className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </span>
              <span>{site.name}</span>
            </Link>

            <p className="text-body font-medium text-card">{site.tagline}</p>
            <p className="max-w-sm text-caption leading-relaxed text-on-dark-soft">
              {site.description}
            </p>

            {hasContactDetails && (
              <div className="space-y-2 pt-2 text-caption text-on-dark-soft">
                {site.contactEmail && (
                  <p>
                    <a
                      href={`mailto:${site.contactEmail}`}
                      className="inline-flex min-h-touch-min items-center gap-2 text-on-dark-soft hover:text-card focus-visible:text-card"
                    >
                      <Mail className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>{site.contactEmail}</span>
                    </a>
                  </p>
                )}
                {site.phone && (
                  <p>
                    <a
                      href={`tel:${site.phone}`}
                      className="inline-flex min-h-touch-min items-center gap-2 text-on-dark-soft hover:text-card focus-visible:text-card"
                    >
                      <Phone className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>{site.phone}</span>
                    </a>
                  </p>
                )}
                {socialEntries.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {socialEntries.map(([network, url]) => (
                      <a
                        key={network}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={network}
                        className="inline-flex min-h-touch-min min-w-touch-min items-center justify-center rounded-button border border-on-dark-line px-2.5 text-on-dark-soft hover:border-card hover:text-card focus-visible:text-card"
                      >
                        <Globe className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        <span className="ml-1.5 capitalize">{network}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="font-heading text-section-mobile text-card">Explore</h2>
            <ul className="flex flex-col">
              {EXPLORE_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex min-h-touch-min items-center text-body text-on-dark-soft transition-colors hover:text-card focus-visible:text-card"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h2 className="font-heading text-section-mobile text-card">Support</h2>
            <ul className="flex flex-col">
              {SUPPORT_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex min-h-touch-min items-center text-body text-on-dark-soft transition-colors hover:text-card focus-visible:text-card"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h2 className="font-heading text-section-mobile text-card">Get started</h2>
            <ul className="flex flex-col">
              {GET_STARTED_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex min-h-touch-min items-center text-body text-on-dark-soft transition-colors hover:text-card focus-visible:text-card"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-on-dark-line pt-6 text-caption text-on-dark-soft desktop:flex-row desktop:items-center desktop:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                © {currentYear} {site.name}
              </span>
              {/* TODO: Confirm the exact attribution wording against Open Food Facts' current terms. */}
              <span>
                Product data from{' '}
                <a
                  href={site.dataSource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-on-dark-soft underline hover:text-card focus-visible:text-card"
                >
                  {site.dataSource.name}
                </a>
              </span>
            </div>
            <p className="text-on-dark-muted">
              Information from label data. Not medical advice or a safety guarantee. Missing data is
              not zero.
            </p>
          </div>

          <div className="shrink-0">
            <Button type="button" variant="onDark" onClick={handleBackToTop}>
              Back to top
            </Button>
          </div>
        </div>
      </div>
    </footer>
  )
}
