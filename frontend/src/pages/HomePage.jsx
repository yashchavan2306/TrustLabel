import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  FlaskConical,
  ListChecks,
  RefreshCw,
  Scale,
  ScanBarcode,
  Search,
  ShieldAlert,
  UserCheck,
} from 'lucide-react'
import { LimitationsNotice } from '@/components/common/LimitationsNotice'
import { ManualBarcodeForm } from '@/components/scanner/ManualBarcodeForm'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useHealth } from '@/hooks/useHealth'

function DatabaseStatusRow({ name, status }) {
  const isOk = status === 'ok'
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-background/70 px-3 py-2 text-sm">
      <span className="flex items-center gap-2 font-medium text-foreground">
        <Database className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        {name}
      </span>
      <Badge variant={isOk ? 'default' : 'secondary'}>
        {isOk ? 'Connected (ok)' : 'Unavailable'}
      </Badge>
    </div>
  )
}

const DOSSIER_PILLARS = [
  {
    icon: Scale,
    title: 'Basis-Aware Nutrition',
    detail:
      'Thresholds checked on explicit 100 g / 100 ml basis; missing numbers always read Not available.',
  },
  {
    icon: ShieldAlert,
    title: '5-State Allergen Matrix',
    detail:
      'Contains, may contain, not declared, unknown, and conflicting kept visually unmistakable.',
  },
  {
    icon: ListChecks,
    title: 'Ingredient & INS Spotlight',
    detail:
      'Highlights functional additives (INS codes) while preserving every unmatched label term.',
  },
  {
    icon: UserCheck,
    title: 'Separate Personal Check',
    detail: 'Signed-in allergy compatibility stays clearly separated from general label findings.',
  },
]

export function HomePage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useHealth()

  return (
    <div className="space-y-8">
      {/* Editorial scan-first split hero */}
      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        <div className="grid lg:grid-cols-12">
          <div className="space-y-6 p-6 sm:p-10 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="font-mono text-[11px] uppercase tracking-wider">
                Label Dossier · Open Food Facts
              </Badge>
              <Badge variant="outline" className="text-[11px]">
                No fabricated scores
              </Badge>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Decode packaged food labels by barcode with verifiable evidence.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
                Inspect nutrient thresholds per 100 g or 100 ml, functional additives, parsed
                ingredients, 5-state allergen declarations, and data freshness in one structured
                report.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-background/80 p-4">
              <ManualBarcodeForm />
            </div>

            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="min-h-[44px]">
                <Link to="/scanner">
                  <ScanBarcode className="h-4 w-4" aria-hidden="true" />
                  Open Camera Scanner
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="min-h-[44px]">
                <Link to="/search">
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Search Catalog
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="min-h-[44px]">
                <Link to="/compare">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                  Compare Products
                </Link>
              </Button>
            </div>
          </div>

          <aside
            aria-label="What each product dossier checks"
            className="flex flex-col justify-between gap-4 border-t border-border bg-secondary/50 p-6 sm:p-8 lg:col-span-5 lg:border-t-0 lg:border-l"
          >
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                Deterministic Inspection Structure
              </p>
              <p className="text-sm text-muted-foreground">
                Every scanned label opens a transparent multi-part dossier:
              </p>
            </div>

            <div className="space-y-2.5">
              {DOSSIER_PILLARS.map((pillar) => {
                const Icon = pillar.icon
                return (
                  <div
                    key={pillar.title}
                    className="flex items-start gap-3 rounded-xl border border-border/80 bg-card p-3.5"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="space-y-0.5">
                      <h2 className="text-sm font-semibold text-foreground">{pillar.title}</h2>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {pillar.detail}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </aside>
        </div>
      </section>

      {/* Live Backend Status + Honest Limitations */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Transparent Label Rules</CardTitle>
              <CardDescription>
                What stays deliberately distinct from consumer marketing claims.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-background/70 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-primary">
                    Null discipline
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Missing nutrients render as &ldquo;Not available&rdquo; and are never coerced to
                    zero or silently averaged.
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background/70 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-primary">
                    No black-box scores
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Findings report exact thresholds, rule versions, and label evidence rather than
                    star ratings or health verdicts.
                  </p>
                </div>
              </div>
              <LimitationsNotice />
            </CardContent>
          </Card>
        </div>

        {/* Live Backend Health Status */}
        <Card aria-live="polite">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
                Backend Status
              </CardTitle>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => refetch()}
                disabled={isFetching}
                aria-label="Refresh backend health status"
                className="min-h-[44px] min-w-[44px]"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </Button>
            </div>
            <CardDescription>Live status from GET /api/v1/health</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading && (
              <div className="space-y-2" aria-label="Loading backend status">
                <div className="h-9 animate-pulse rounded-md bg-muted" />
                <div className="h-9 animate-pulse rounded-md bg-muted" />
                <div className="h-9 animate-pulse rounded-md bg-muted" />
              </div>
            )}

            {!isLoading && isError && (
              <div
                role="alert"
                className="space-y-2 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900"
              >
                <p className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Backend unreachable
                </p>
                <p className="text-xs leading-relaxed">
                  {error?.error?.message ||
                    'Could not connect to the FastAPI backend. Start the backend server or use mock product mode.'}
                </p>
              </div>
            )}

            {!isLoading && !isError && data && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-sm text-indigo-950">
                  <span className="flex items-center gap-2 font-medium">
                    <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                    API Status
                  </span>
                  <span className="font-mono text-xs font-semibold uppercase">
                    {data.status} (v{data.version})
                  </span>
                </div>
                <DatabaseStatusRow name="MongoDB" status={data.databases?.mongodb} />
                <DatabaseStatusRow name="PostgreSQL" status={data.databases?.postgres} />
                <p className="text-xs text-muted-foreground">
                  Environment: <span className="font-mono">{data.app_env}</span>
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
