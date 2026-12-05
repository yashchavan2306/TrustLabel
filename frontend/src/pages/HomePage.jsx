import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  Scale,
  ScanBarcode,
  Search,
  ShieldAlert,
} from 'lucide-react'
import { LimitationsNotice } from '@/components/common/LimitationsNotice'
import { ManualBarcodeForm } from '@/components/scanner/ManualBarcodeForm'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useHealth } from '@/hooks/useHealth'

function DatabaseStatusRow({ name, status }) {
  const isOk = status === 'ok'
  return (
    <div className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm">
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

export function HomePage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useHealth()

  return (
    <div className="space-y-8">
      {/* Hero section */}
      <section className="rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-10">
        <Badge variant="secondary" className="mb-4">
          Open Food Facts · Transparent Label Intelligence
        </Badge>
        <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Understand packaged food labels with transparent, evidence-based analysis.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
          Look up any packaged product by barcode to inspect normalized ingredients,
          measurement-basis nutrition values, declared and conflicting allergens, data
          freshness, and comparable same-category alternatives.
        </p>
        <div className="mt-6 max-w-2xl">
          <ManualBarcodeForm />
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg" className="min-h-[44px]">
            <Link to="/scanner">
              <ScanBarcode className="h-4 w-4" aria-hidden="true" />
              Scan or Enter Barcode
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
      </section>

      {/* Capabilities + Backend Health */}
      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>What the platform checks</CardTitle>
            <CardDescription>
              Deterministic rules explain label facts without inventing missing numbers.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-border p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <ShieldAlert className="h-4 w-4 text-primary" aria-hidden="true" />
                Five-state Allergen Review
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Separates confirmed declarations, traces, missing declarations (unknown),
                and label-vs-ingredient conflicts. Missing data is never shown as safe.
              </p>
            </div>
            <div className="rounded-lg border border-border p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Scale className="h-4 w-4 text-primary" aria-hidden="true" />
                Basis-aware Nutrition & Comparison
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Shows explicit measurement basis (per 100 g, 100 ml, or serving), keeps
                missing nutrients as &ldquo;Not available&rdquo;, and compares only matching categories.
              </p>
            </div>
          </CardContent>
        </Card>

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
              <div className="space-y-3 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900">
                <div className="flex items-center gap-2 font-medium">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Backend unreachable</span>
                </div>
                <p className="text-xs leading-relaxed">
                  {error?.error?.message || 'Unable to connect to the FastAPI backend.'}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => refetch()}
                  className="min-h-[40px] w-full"
                >
                  Retry connection
                </Button>
              </div>
            )}

            {!isLoading && !isError && data && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-md border border-emerald-300/70 bg-emerald-50/70 px-3 py-2 text-sm text-emerald-950">
                  <span className="flex items-center gap-2 font-medium">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    API Online ({data.status})
                  </span>
                  <span className="text-xs text-emerald-800">
                    {data.app_env} · v{data.version}
                  </span>
                </div>
                <DatabaseStatusRow name="MongoDB" status={data.databases?.mongodb} />
                <DatabaseStatusRow name="PostgreSQL" status={data.databases?.postgres} />
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <LimitationsNotice />
    </div>
  )
}
