import { Link } from 'react-router-dom'
import { Check, Droplet, Info, List, ScanLine, TriangleAlert, UserCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Chip } from '@/components/ui/chip'
import { Row } from '@/components/ui/row'
import { Tile } from '@/components/ui/tile'
import { SITE } from '@/config/site'
import { usePageMeta } from '@/hooks/usePageMeta'

const HERO_FACTS = [
  'Open data source',
  'Findings from published rules',
  'Missing data shown, never hidden',
]

const HOW_IT_WORKS_CARDS = [
  {
    number: '1',
    badgeClass: 'bg-chip-amber-bg text-chip-amber-text',
    icon: ScanLine,
    title: 'Scan or search',
    description: 'Point your camera at the barcode or type the number. No account needed.',
  },
  {
    number: '2',
    badgeClass: 'bg-indigo-tint text-step-indigo-text',
    icon: List,
    title: 'Read the label snapshot',
    description:
      'See nutrition, allergens, ingredients and data completeness at a glance, then open the details and the reasons behind each finding.',
  },
  {
    number: '3',
    badgeClass: 'bg-chip-teal-bg text-chip-teal-text',
    icon: UserCheck,
    title: 'Check it against your needs',
    description:
      'Add your allergies and preferences for a separate personal check. When we cannot confirm something, we say so.',
  },
]

/**
 * Public landing page at `/` (Task L2 Hero + How it works sections).
 */
export function LandingPage() {
  usePageMeta('Home', SITE.description)

  return (
    <div className="w-full">
      {/* Section 1: Hero */}
      <section
        aria-labelledby="landing-hero-heading"
        className="w-full bg-ink py-[48px] text-card desktop:py-[72px]"
      >
        <div className="mx-auto grid max-w-container grid-cols-1 items-center gap-10 px-container-x-tablet desktop:grid-cols-[1.1fr_1fr] desktop:gap-8 desktop:px-container-x">
          <div className="min-w-0 space-y-6">
            <Chip variant="ink">Open data, clear findings</Chip>

            <div className="space-y-4">
              <h1
                id="landing-hero-heading"
                className="font-heading text-[34px] leading-[1.1] text-card desktop:text-[52px] desktop:leading-[1.1]"
              >
                Understand every label.
              </h1>
              <p className="max-w-[540px] text-[18px] leading-relaxed text-on-dark-soft">
                Scan a barcode or search a product to see the ingredients, nutrition and declared
                allergens, with the data source and everything that is missing.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" size="lg" asChild>
                <Link to="/app">Open the app</Link>
              </Button>
              <Button variant="onDark" size="lg" asChild>
                <Link to="/rating">How we rate</Link>
              </Button>
            </div>

            <ul className="flex flex-col gap-2 pt-1 text-caption text-on-dark-soft tablet:flex-row tablet:flex-wrap tablet:gap-x-5 tablet:gap-y-2">
              {HERO_FACTS.map((fact) => (
                <li key={fact} className="inline-flex items-center gap-2">
                  <Check
                    className="h-4 w-4 shrink-0 text-saffron"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right: decorative CSS phone mockup built from DESIGN.md components */}
          <div className="min-w-0">
            <div
              aria-hidden="true"
              data-testid="hero-phone-mockup"
              className="mx-auto w-full max-w-[360px] overflow-hidden rounded-[36px] border-[8px] border-ink-2 bg-card text-ink"
            >
              <div className="bg-ink px-4 py-3 text-card">
                <p className="font-heading text-body font-semibold text-card">Sample masala oats</p>
              </div>

              <div className="space-y-3 p-4">
                <div className="grid grid-cols-2 gap-2">
                  <Tile
                    variant="amber"
                    icon={Droplet}
                    label="Nutrition"
                    value="1 above threshold"
                    className="gap-1.5 p-2.5"
                  />
                  <Tile
                    variant="coral"
                    icon={TriangleAlert}
                    label="Allergens"
                    value="Soy unknown"
                    className="gap-1.5 p-2.5"
                  />
                  <Tile
                    variant="indigo"
                    icon={List}
                    label="Ingredients"
                    value="All matched"
                    className="gap-1.5 p-2.5"
                  />
                  <Tile
                    variant="teal"
                    icon={Info}
                    label="Data"
                    value="Partial, 2 missing"
                    className="gap-1.5 p-2.5"
                  />
                </div>

                <div className="rounded-button border border-border bg-card px-3">
                  <Row
                    showDivider={false}
                    label="Sugars 12 g"
                    chipLabel="Above threshold"
                    chipVariant="amber"
                  />
                  <Row showDivider label="Soy" chipLabel="Unknown" chipVariant="dashed" />
                </div>
              </div>
            </div>

            <p className="mt-3 text-center text-caption text-on-dark-muted desktop:hidden">
              Sample data for illustration
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: How it works */}
      <section aria-labelledby="landing-how-heading" className="w-full bg-page py-[72px]">
        <div className="mx-auto max-w-container px-container-x-tablet desktop:px-container-x">
          <div className="mx-auto max-w-2xl text-center">
            <h2
              id="landing-how-heading"
              className="font-heading text-report-mobile text-ink desktop:text-[32px]"
            >
              How it works
            </h2>
            <p className="mt-2 text-body text-text-2">
              Three steps from barcode to a clear picture.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-gap-stack desktop:grid-cols-3">
            {HOW_IT_WORKS_CARDS.map((step) => {
              const Icon = step.icon
              return (
                <Card key={step.number} className="min-w-0 gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-iconbox font-heading text-body font-semibold ${step.badgeClass}`}
                    >
                      {step.number}
                    </span>
                    <Icon className="h-5 w-5 text-muted" strokeWidth={2} aria-hidden="true" />
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-heading text-section-desktop text-ink">{step.title}</h3>
                    <p className="text-body leading-relaxed text-text-2">{step.description}</p>
                  </div>
                </Card>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
