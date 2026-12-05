import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  History as HistoryIcon,
  Package,
  RefreshCw,
  ScanBarcode,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useScanHistory } from '@/hooks/useUserAccount'
import { formatNullableValue, formatTimestamp } from '@/utils/formatters'

const PAGE_SIZE = 5

export function HistoryPage() {
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, error, refetch, isFetching } = useScanHistory(
    page,
    PAGE_SIZE,
  )

  const items = data?.items || []
  const total = data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <HistoryIcon className="h-6 w-6 text-primary" aria-hidden="true" />
            Scan History
          </h1>
          <p className="text-sm text-muted-foreground">
            Products you previously looked up while signed in ({total} total).
          </p>
        </div>

        <Button asChild className="min-h-[44px]">
          <Link to="/scanner">
            <ScanBarcode className="h-4 w-4" aria-hidden="true" />
            Scan Product
          </Link>
        </Button>
      </div>

      {isLoading && (
        <div className="space-y-3" aria-label="Loading scan history">
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
        </div>
      )}

      {!isLoading && isError && (
        <Card className="border-red-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-900">
              <AlertTriangle className="h-5 w-5 text-red-700" aria-hidden="true" />
              Unable to Load History
            </CardTitle>
            <CardDescription>
              {error?.error?.message || 'Could not retrieve your scan history.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="min-h-[44px]"
            >
              <RefreshCw
                className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && items.length === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>No scan history yet</CardTitle>
            <CardDescription>
              Barcodes you scan or look up while signed in will appear here for quick access.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="min-h-[44px]">
              <Link to="/scanner">Scan your first product</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && items.length > 0 && (
        <div className="space-y-4">
          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.product_name || item.barcode}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <p className="font-semibold text-foreground">
                      {formatNullableValue(item.product_name)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Brand: {formatNullableValue(item.brand)} · Barcode{' '}
                      <span className="font-mono">{item.barcode}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Scanned: {formatTimestamp(item.scanned_at)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm" className="min-h-[44px]">
                    <Link to={`/product/${item.barcode}`}>Label</Link>
                  </Button>
                  <Button asChild size="sm" className="min-h-[44px]">
                    <Link to={`/product/${item.barcode}/analysis`}>Analysis</Link>
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm">
            <span className="text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[44px]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[44px]"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
