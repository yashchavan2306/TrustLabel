import { Droplet, Info, List, ScanLine, Search, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Chip } from '@/components/ui/chip'
import { Field } from '@/components/ui/field'
import { IconBox } from '@/components/ui/icon-box'
import { Row } from '@/components/ui/row'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusNotice } from '@/components/ui/status-notice'
import { Tile } from '@/components/ui/tile'
import {
  CHIP_TOKEN_PAIRS,
  CORE_COLOR_TOKENS,
  RADIUS_TOKENS,
  SPACING_AND_BREAKPOINT_TOKENS,
  THUMBNAIL_TOKENS,
  TILE_TOKEN_GROUPS,
  TYPE_SIZE_TOKENS,
} from '@/styles/tokenMetadata'

function readCssTokenValue(cssVar) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return cssVar
  }
  const value = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim()
  return value || cssVar
}

const TILE_SHOWCASE_ICONS = {
  amber: Droplet,
  coral: TriangleAlert,
  indigo: List,
  teal: Info,
}

/**
 * Development-only reference route (/dev/tokens) inspecting all DESIGN.md tokens
 * and UI primitives solely via CSS custom properties and Tailwind tokens.
 */
export function TokenSheet() {
  return (
    <div className="mx-auto max-w-container space-y-8">
      <header className="space-y-2 rounded-card border border-border bg-card p-5">
        <p className="text-caption text-muted">
          Development Token Verification Sheet (/dev/tokens)
        </p>
        <h1 className="text-report-mobile desktop:text-report-desktop text-ink">
          Design System Tokens
        </h1>
        <p className="text-body text-text-2">
          Mirrors every token from <span className="font-mono">frontend/DESIGN.md</span> across{' '}
          <span className="font-mono">tailwind.config.js</span>,{' '}
          <span className="font-mono">src/styles/tokens.css</span>, and{' '}
          <span className="font-mono">src/components/ui</span>.
        </p>
      </header>

      <section aria-label="Core colour tokens" className="space-y-4">
        <h2 className="text-section-mobile desktop:text-section-desktop text-ink">Core Colours</h2>
        <div className="grid grid-cols-2 gap-4 tablet:grid-cols-3 desktop:grid-cols-4">
          {CORE_COLOR_TOKENS.map((token) => (
            <div
              key={token.name}
              data-token-swatch={token.name}
              className="rounded-card border border-border bg-card p-4"
            >
              <div
                className="h-14 w-full rounded-input border border-border"
                style={{ backgroundColor: `var(${token.cssVar})` }}
              />
              <p className="mt-2.5 text-sm font-semibold text-ink">{token.name}</p>
              <p className="font-mono text-xs text-muted">{readCssTokenValue(token.cssVar)}</p>
              <p className="mt-1 text-xs text-text-2">{token.use}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="UI component variants" className="space-y-6">
        <h2 className="text-section-mobile desktop:text-section-desktop text-ink">
          UI Components (src/components/ui)
        </h2>

        <Card>
          <CardHeader>
            <CardTitle>Button Variants & States</CardTitle>
            <CardDescription>
              Primary (48px / lg 52px), secondary (44px), onDark, link, disabled, and loading.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary 48px</Button>
              <Button variant="primary" size="lg">
                Scan lg 52px
              </Button>
              <Button variant="secondary">Secondary 44px</Button>
              <Button variant="link">Link button</Button>
              <Button variant="primary" disabled>
                Disabled
              </Button>
              <Button variant="primary" loading>
                Loading
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-3 rounded-card bg-ink p-4">
              <Button variant="primary">On dark primary</Button>
              <Button variant="onDark">On dark outline</Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Chip Variants</CardTitle>
            <CardDescription>
              All 7 status chip variants (12px, radius 99, optional leading icon).
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {CHIP_TOKEN_PAIRS.map((chip) => (
              <Chip
                key={chip.name}
                variant={chip.name}
                icon={chip.name === 'coral' ? TriangleAlert : Info}
              >
                {chip.name}: {chip.sample}
              </Chip>
            ))}
          </CardContent>
        </Card>

        <div className="grid gap-4 desktop:grid-cols-2">
          <Card variant="default">
            <CardHeader>
              <CardTitle>Default Card</CardTitle>
              <CardDescription>White surface, 1px border, radius 18px.</CardDescription>
            </CardHeader>
            <CardContent>
              <Row
                label="Total sugars"
                chipLabel="Above threshold"
                chipVariant="amber"
                showDivider={false}
              />
              <Row label="Sodium" chipLabel="Within threshold" chipVariant="teal" />
              <Row label="Gluten" chipLabel="Contains" chipVariant="coral" />
            </CardContent>
          </Card>

          <Card variant="personal">
            <CardHeader>
              <CardTitle>Personal Compatibility Card</CardTitle>
              <CardDescription>Dashed indigo border with indigo-wash background.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Chip variant="dashed" icon={TriangleAlert}>
                Cannot confirm
              </Chip>
              <p className="text-caption text-text-2">
                Incomplete allergen declarations prevent confirming personal compatibility.
              </p>
              <Button variant="secondary">Update my allergies</Button>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-2 gap-4 desktop:grid-cols-4">
          {TILE_TOKEN_GROUPS.map((tile) => (
            <Tile
              key={tile.name}
              variant={tile.name}
              icon={TILE_SHOWCASE_ICONS[tile.name]}
              label={tile.label}
              value={`Tile · ${tile.name}`}
            />
          ))}
        </div>

        <div className="grid gap-4 desktop:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Field, IconBox & Skeleton</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field
                label="Search a product or brand"
                leadingIcon={Search}
                placeholder="8901234567890"
                hint="Enter 8, 12, 13, or 14 barcode digits."
              />
              <Field
                label="Invalid barcode field"
                defaultValue="123"
                error="Barcode must be 8, 12, 13, or 14 digits."
              />
              <div className="flex flex-wrap items-center gap-3">
                <IconBox variant="scan" size="md" icon={ScanLine} />
                <IconBox variant="amber" size="sm" icon={Droplet} />
                <IconBox variant="coral" size="sm" icon={TriangleAlert} />
                <IconBox variant="indigo" size="sm" icon={List} />
                <IconBox variant="teal" size="sm" icon={Info} />
              </div>
              <div className="space-y-2">
                <Skeleton variant="text" />
                <Skeleton variant="tile" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>StatusNotice Variants</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <StatusNotice
                variant="amber"
                title="Stale cached record"
                description="Fetched earlier because upstream source was unreachable."
              />
              <StatusNotice
                variant="coral"
                title="Contains declared allergen"
                description="Verify physical packaging before consuming."
              />
              <StatusNotice
                variant="indigo"
                title="Personal check notice"
                description="Dashed indigo wash highlights personal compatibility limits."
              />
              <StatusNotice
                variant="teal"
                title="Complete record"
                description="All expected label fields are populated."
              />
            </CardContent>
          </Card>
        </div>
      </section>

      <section aria-label="Status chip pairs" className="space-y-4">
        <h2 className="text-section-mobile desktop:text-section-desktop text-ink">
          Status Chips (Background / Text)
        </h2>
        <div className="grid gap-4 tablet:grid-cols-2 desktop:grid-cols-3">
          {CHIP_TOKEN_PAIRS.map((chip) => (
            <div
              key={chip.name}
              data-chip-token={chip.name}
              className="flex items-center justify-between gap-3 rounded-card border border-border bg-card p-4"
            >
              <div>
                <p className="text-sm font-semibold text-ink">chip-{chip.name}</p>
                <p className="font-mono text-xs text-muted">
                  {readCssTokenValue(chip.bgVar)} / {readCssTokenValue(chip.textVar)}
                </p>
              </div>
              <Chip variant={chip.name}>{chip.sample}</Chip>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Snapshot tile tokens" className="space-y-4">
        <h2 className="text-section-mobile desktop:text-section-desktop text-ink">
          Tiles & Thumbnails
        </h2>
        <div className="grid grid-cols-2 gap-4 desktop:grid-cols-4">
          {TILE_TOKEN_GROUPS.map((tile) => (
            <div
              key={tile.name}
              data-tile-token={tile.name}
              className="rounded-tile border border-border p-4"
              style={{ backgroundColor: `var(${tile.bgVar})` }}
            >
              <span
                className="inline-flex h-9 w-9 items-center justify-center rounded-iconbox"
                style={{
                  backgroundColor: `var(${tile.iconBoxVar})`,
                  color: `var(${tile.iconVar})`,
                }}
              >
                <Droplet className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </span>
              <p className="mt-3 text-caption text-text-2">{tile.label}</p>
              <p className="text-tile-value text-ink">tile-{tile.name}</p>
              <p className="mt-1 font-mono text-xs text-muted">
                {readCssTokenValue(tile.bgVar)} / {readCssTokenValue(tile.iconBoxVar)}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-4">
          {THUMBNAIL_TOKENS.map((thumb) => (
            <div
              key={thumb.name}
              data-token-swatch={thumb.name}
              className="flex items-center gap-3 rounded-card border border-border bg-card p-4"
            >
              <div
                className="h-12 w-12 shrink-0 rounded-thumb"
                style={{ backgroundColor: `var(${thumb.cssVar})` }}
              />
              <div>
                <p className="text-sm font-semibold text-ink">{thumb.name}</p>
                <p className="font-mono text-xs text-muted">{readCssTokenValue(thumb.cssVar)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Typography tokens" className="space-y-4">
        <h2 className="text-section-mobile desktop:text-section-desktop text-ink">
          Typography (Sora 600 & Inter 400/500/600)
        </h2>
        <div className="divide-y divide-divider rounded-card border border-border bg-card px-5">
          {TYPE_SIZE_TOKENS.map((t) => (
            <div key={t.name} data-type-token={t.name} className="py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p
                  style={{
                    fontSize: `var(${t.cssVar})`,
                    fontFamily: t.heading ? 'var(--font-heading)' : 'var(--font-body)',
                    fontWeight: t.heading ? 600 : 400,
                  }}
                >
                  Know what is on the label ({t.name})
                </p>
                <span className="font-mono text-xs text-muted">{t.spec}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Radii, spacing, and breakpoints" className="space-y-4">
        <h2 className="text-section-mobile desktop:text-section-desktop text-ink">
          Radii, Spacing & Breakpoints
        </h2>
        <div className="grid grid-cols-2 gap-4 tablet:grid-cols-3 desktop:grid-cols-4">
          {RADIUS_TOKENS.map((r) => (
            <div
              key={r.name}
              data-radius-token={r.name}
              className="flex items-center gap-3 rounded-card border border-border bg-card p-4"
            >
              <div
                className="h-12 w-12 shrink-0 border-2 border-indigo bg-indigo-tint"
                style={{ borderRadius: `var(${r.cssVar})` }}
              />
              <div>
                <p className="text-sm font-semibold text-ink">radius-{r.name}</p>
                <p className="font-mono text-xs text-muted">
                  {readCssTokenValue(r.cssVar) || r.spec}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-3 rounded-card border border-border bg-card p-5 tablet:grid-cols-2 desktop:grid-cols-3">
          {SPACING_AND_BREAKPOINT_TOKENS.map((item) => (
            <div
              key={item.name}
              className="flex items-center justify-between border-b border-divider pb-2 text-xs"
            >
              <span className="font-mono font-medium text-ink">{item.name}</span>
              <span className="font-mono text-muted">
                {readCssTokenValue(item.cssVar) || item.value}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
