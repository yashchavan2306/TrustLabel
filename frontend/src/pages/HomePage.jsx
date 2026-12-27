import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Package, ScanLine, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Chip } from '@/components/ui/chip'
import { Field } from '@/components/ui/field'
import { IconBox } from '@/components/ui/icon-box'
import { Skeleton } from '@/components/ui/skeleton'
import { usePageMeta } from '@/hooks/usePageMeta'
import { MOCK_RECENT_SCANS } from '@/mocks/homeFixtures'
import { validateBarcode } from '@/utils/barcode'

const HOW_IT_WORKS_STEPS = [
  {
    number: '1',
    title: 'Scan',
    description: 'Scan the barcode or type the number.',
    badgeClass: 'bg-chip-amber-bg text-chip-amber-text',
  },
  {
    number: '2',
    title: 'Read the label',
    description: 'See ingredients, nutrition and allergens.',
    badgeClass: 'bg-indigo-tint text-step-indigo-text',
  },
  {
    number: '3',
    title: 'Check yours',
    description: 'Add your allergies for a personal check.',
    badgeClass: 'bg-chip-teal-bg text-chip-teal-text',
  },
]

/**
 * Approved Home page matching DESIGN.md across desktop (>=861px), tablet (641-860px),
 * and mobile (<=640px) breakpoints.
 */
export function HomePage({ recentScans = MOCK_RECENT_SCANS, recentScansLoading = false } = {}) {
  usePageMeta('App')
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [barcodeInput, setBarcodeInput] = useState('')
  const [barcodeError, setBarcodeError] = useState(null)
  const [mobileManualOpen, setMobileManualOpen] = useState(false)

  const handleBarcodeLookup = (event) => {
    event.preventDefault()
    const result = validateBarcode(barcodeInput)
    if (!result.valid) {
      setBarcodeError(result.error)
      return
    }
    setBarcodeError(null)
    navigate(`/product/${result.barcode}`)
  }

  const handleBarcodeChange = (event) => {
    setBarcodeInput(event.target.value)
    if (barcodeError) {
      setBarcodeError(null)
    }
  }

  const handleOpenScanner = () => {
    navigate('/scan')
  }

  const handleToggleMobileManual = () => {
    setMobileManualOpen((prev) => {
      const next = !prev
      if (next) {
        setTimeout(() => document.getElementById('mobile-barcode-input')?.focus?.(), 0)
      }
      return next
    })
  }

  return (
    <div className="w-full">
      {/* Desktop (>=861px) & Tablet (641-860px) view */}
      <div data-viewport="desktop" className="hidden tablet:block">
        <section className="w-full bg-indigo-tint py-[56px]">
          <div className="mx-auto grid max-w-container grid-cols-1 items-center gap-8 px-container-x-tablet desktop:grid-cols-[1.15fr_1fr] desktop:px-container-x">
            <div className="min-w-0">
              <h1 className="font-heading text-report-desktop text-ink desktop:text-home-desktop">
                Know what is on the label
              </h1>
              <p className="mt-4 max-w-[520px] text-[18px] leading-relaxed text-text-2">
                Scan a barcode to see the ingredients, nutrition and declared allergens, with the
                data source and what is missing.
              </p>

              <div role="search" className="mt-6 max-w-[520px]">
                <label htmlFor="desktop-home-search" className="sr-only">
                  Search a product or brand
                </label>
                <div className="relative flex items-center">
                  <Search
                    className="pointer-events-none absolute left-4 h-[18px] w-[18px] text-muted"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <input
                    id="desktop-home-search"
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search a product or brand"
                    className="min-h-[52px] w-full rounded-input border border-hero-border bg-card pl-11 pr-4 text-body text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-scan-card bg-ink p-8 text-card">
              <h2 className="font-heading text-[22px] font-semibold text-card">Scan a barcode</h2>
              <p className="mt-2 text-body text-on-dark-soft">
                Use your camera, or type the number printed under the bars.
              </p>

              <form onSubmit={handleBarcodeLookup} noValidate className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="desktop-barcode-input"
                    className="block text-caption font-medium text-on-dark-soft"
                  >
                    Barcode number
                  </label>
                  <input
                    id="desktop-barcode-input"
                    type="text"
                    inputMode="numeric"
                    value={barcodeInput}
                    onChange={handleBarcodeChange}
                    placeholder="8901234567890"
                    aria-invalid={barcodeError ? 'true' : undefined}
                    aria-describedby={barcodeError ? 'desktop-barcode-error' : undefined}
                    className="min-h-[52px] w-full rounded-input border border-hero-border bg-card px-4 text-body text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo"
                  />
                  {barcodeError && (
                    <p
                      id="desktop-barcode-error"
                      role="alert"
                      className="rounded-button bg-chip-coral-bg px-3 py-2 text-caption font-medium text-chip-coral-text"
                    >
                      {barcodeError}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    className="w-full"
                    onClick={handleOpenScanner}
                  >
                    Open scanner
                  </Button>
                  <Button type="submit" variant="onDark" size="lg" className="w-full">
                    Look up
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-container px-container-x-tablet py-8 desktop:px-container-x">
          <section aria-labelledby="desktop-recent-scans-heading">
            <h2
              id="desktop-recent-scans-heading"
              className="font-heading text-section-desktop text-ink"
            >
              Recent scans
            </h2>
            {recentScansLoading ? (
              <div
                aria-label="Loading recent scans"
                className="mt-4 grid grid-cols-1 gap-gap-tile tablet:grid-cols-2 desktop:grid-cols-3"
              >
                {[1, 2, 3].map((item) => (
                  <Card key={item} className="flex-row items-center gap-3.5">
                    <Skeleton variant="text" className="h-14 w-14 shrink-0 rounded-thumb" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <Skeleton variant="text" className="h-4 w-3/4" />
                      <Skeleton variant="text" className="h-3.5 w-1/2" />
                    </div>
                    <Skeleton variant="text" className="h-6 w-20 rounded-chip" />
                  </Card>
                ))}
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-gap-tile tablet:grid-cols-2 desktop:grid-cols-3">
                {recentScans.map((scan) => (
                  <Link
                    key={scan.barcode}
                    to={`/product/${scan.barcode}`}
                    className="group block min-w-0 rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo"
                  >
                    <Card className="h-full flex-row items-center gap-3.5 transition-colors group-hover:border-indigo">
                      <span
                        className={`inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-thumb ${scan.thumbClass}`}
                        aria-hidden="true"
                      >
                        <Package className="h-5 w-5 text-ink" strokeWidth={2} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-ink">{scan.name}</p>
                        <p className="truncate text-caption text-muted">
                          {scan.brand ?? 'Not available'}
                        </p>
                      </div>
                      <Chip variant={scan.statusVariant}>{scan.statusLabel}</Chip>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="how-it-works-heading" className="mt-10">
            <h2 id="how-it-works-heading" className="font-heading text-section-desktop text-ink">
              How it works
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-gap-tile tablet:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((step) => (
                <Card key={step.number} className="gap-3">
                  <span
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-iconbox font-semibold ${step.badgeClass}`}
                  >
                    {step.number}
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-heading text-body font-semibold text-ink">{step.title}</h3>
                    <p className="text-caption text-muted">{step.description}</p>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Mobile (<=640px) view */}
      <div data-viewport="mobile" className="tablet:hidden">
        <section className="w-full rounded-b-band bg-ink px-container-x-tablet pt-8 pb-[60px]">
          <p className="text-[13px] font-medium text-on-dark-muted">Welcome back</p>
          <h1 className="mt-1 font-heading text-home-mobile text-card">Check a label</h1>

          <div role="search" className="mt-5">
            <label htmlFor="mobile-home-search" className="sr-only">
              Search a product or brand
            </label>
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-4 h-[18px] w-[18px] text-muted"
                strokeWidth={2}
                aria-hidden="true"
              />
              <input
                id="mobile-home-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search a product or brand"
                className="min-h-[50px] w-full rounded-input border border-hero-border bg-card pl-11 pr-4 text-body text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo"
              />
            </div>
          </div>
        </section>

        <div className="px-container-x-tablet">
          <Card className="-mt-[36px] shadow-scan-card">
            <div className="flex items-center gap-3.5">
              <IconBox variant="scan" size="md" icon={ScanLine} />
              <div>
                <h2 className="font-heading text-[18px] font-semibold text-ink">Scan a barcode</h2>
                <p className="text-caption text-muted">Camera or manual entry</p>
              </div>
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              className="w-full"
              onClick={handleOpenScanner}
            >
              Open scanner
            </Button>

            <div className="flex justify-center">
              <Button
                type="button"
                variant="link"
                aria-expanded={mobileManualOpen}
                onClick={handleToggleMobileManual}
              >
                Enter barcode instead
              </Button>
            </div>

            {mobileManualOpen && (
              <form
                onSubmit={handleBarcodeLookup}
                noValidate
                className="space-y-3 border-t border-divider pt-3"
              >
                <Field
                  id="mobile-barcode-input"
                  label="Barcode number"
                  type="text"
                  inputMode="numeric"
                  value={barcodeInput}
                  onChange={handleBarcodeChange}
                  placeholder="8901234567890"
                  error={barcodeError}
                />
                <Button type="submit" variant="secondary" className="w-full">
                  Look up
                </Button>
              </form>
            )}
          </Card>
        </div>

        <section
          aria-labelledby="mobile-recent-scans-heading"
          className="px-container-x-tablet pt-6 pb-8"
        >
          <h2
            id="mobile-recent-scans-heading"
            className="mb-3 font-heading text-section-mobile text-ink"
          >
            Recent scans
          </h2>
          {recentScansLoading ? (
            <Card className="gap-0" aria-label="Loading recent scans">
              {[1, 2, 3].map((item, index) => (
                <div
                  key={item}
                  className={`flex items-center justify-between gap-3 py-row-y ${
                    index > 0 ? 'border-t border-divider' : ''
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Skeleton variant="text" className="h-11 w-11 shrink-0 rounded-thumb" />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <Skeleton variant="text" className="h-4 w-3/4" />
                      <Skeleton variant="text" className="h-3.5 w-1/2" />
                    </div>
                  </div>
                  <Skeleton variant="text" className="h-6 w-20 rounded-chip" />
                </div>
              ))}
            </Card>
          ) : (
            <Card className="gap-0">
              {recentScans.map((scan, index) => (
                <Link
                  key={scan.barcode}
                  to={`/product/${scan.barcode}`}
                  className={`flex min-h-touch-min min-w-0 items-center justify-between gap-3 py-row-y focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo ${
                    index > 0 ? 'border-t border-divider' : ''
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-thumb ${scan.thumbClass}`}
                      aria-hidden="true"
                    >
                      <Package className="h-[18px] w-[18px] text-ink" strokeWidth={2} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{scan.name}</p>
                      <p className="truncate text-caption text-muted">
                        {scan.brand ?? 'Not available'}
                      </p>
                    </div>
                  </div>
                  <Chip variant={scan.statusVariant}>{scan.statusLabel}</Chip>
                </Link>
              ))}
            </Card>
          )}
        </section>
      </div>
    </div>
  )
}
