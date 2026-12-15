import { useId, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeftRight,
  GitCompare,
  Package,
  RefreshCw,
} from 'lucide-react'
import { LimitationsNotice } from '@/components/common/LimitationsNotice'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useProductAlternatives } from '@/hooks/useProductDiscovery'
import { MOCK_DISCOVERY_PRODUCTS } from '@/mocks/discoveryFixtures'
import { isUsingAlternativesMocks } from '@/services/productService'
import { formatNullableValue } from '@/utils/formatters'

const REFERENCE_PRODUCTS = Object.values(MOCK_DISCOVERY_PRODUCTS)

export function AlternativesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const selectId = useId()
  const inputId = useId()

  const activeBarcode = searchParams.get('barcode') || ''
  const [manualInput, setManualInput] = useState(activeBarcode)

  const { data, isLoading, isError, error, refetch, isFetching } =
    useProductAlternatives(activeBarcode)

  const items = data?.items || []
  const knownProduct = MOCK_DISCOVERY_PRODUCTS[activeBarcode]

  const selectProduct = (barcode) => {
    setManualInput(barcode)
    if (barcode) {
      setSearchParams({ barcode })
    } else {
      setSearchParams({})
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ArrowLeftRight className="h-6 w-6 text-primary" aria-hidden="true" />
          Comparable Alternatives
        </h1>
        <p className="text-sm text-muted-foreground">
          Explore same-category packaged products with factual nutrient differences derived from
          label data.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Select a reference product</CardTitle>
          <CardDescription>
            Pick a catalog product or enter a barcode to find same-category alternatives.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label htmlFor={selectId} className="sr-only">
                Choose reference product
              </label>
              <select
                id={selectId}
                value={knownProduct ? activeBarcode : ''}
                onChange={(e) => selectProduct(e.target.value)}
                className="min-h-[44px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <option value="">-- Choose a product --</option>
                {REFERENCE_PRODUCTS.map((prod) => (
                  <option key={prod.barcode} value={prod.barcode}>
                    {prod.name} ({prod.barcode})
                  </option>
                ))}
              </select>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                selectProduct(manualInput.trim())
              }}
              className="flex gap-2"
            >
              <label htmlFor={inputId} className="sr-only">
                Enter reference barcode
              </label>
              <input
                id={inputId}
                type="text"
                inputMode="numeric"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Or enter barcode (e.g. 8901234567890)"
                className="min-h-[44px] flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
              <Button type="submit" className="min-h-[44px]">
                Find
              </Button>
            </form>
          </div>

          {isUsingAlternativesMocks() && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Sample products:</span>
              <button
                type="button"
                onClick={() => selectProduct('8901234567890')}
                className="min-h-[36px] rounded-md border border-border bg-muted/40 px-2.5 py-1 font-medium text-foreground hover:bg-accent"
              >
                Whole Grain Breakfast Flakes
              </button>
              <button
                type="button"
                onClick={() => selectProduct('96385074')}
                className="min-h-[36px] rounded-md border border-border bg-muted/40 px-2.5 py-1 font-medium text-foreground hover:bg-accent"
              >
                No alternatives fixture (96385074)
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {!activeBarcode && (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Choose a product above to view same-category alternatives and the reason each was
            surfaced.
          </CardContent>
        </Card>
      )}

      {activeBarcode && isLoading && (
        <div className="space-y-3" aria-label="Loading alternatives">
          <div className="h-24 animate-pulse rounded-xl bg-muted" />
          <div className="h-24 animate-pulse rounded-xl bg-muted" />
        </div>
      )}

      {activeBarcode && !isLoading && isError && (
        <Card className="border-red-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-900">
              <AlertTriangle className="h-5 w-5 text-red-700" aria-hidden="true" />
              Unable to Find Alternatives
            </CardTitle>
            <CardDescription>
              {error?.error?.message || 'Could not load alternatives for this barcode.'}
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

      {activeBarcode && !isLoading && !isError && data && items.length === 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">No comparable alternatives found</CardTitle>
            <CardDescription>
              No comparable alternatives were found in the same category for barcode{' '}
              <span className="font-mono font-medium text-foreground">{activeBarcode}</span>.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {activeBarcode && !isLoading && !isError && data && items.length > 0 && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Found {items.length} same-category alternative{items.length === 1 ? '' : 's'} for{' '}
            <strong className="text-foreground">
              {knownProduct ? knownProduct.name : activeBarcode}
            </strong>
            .
          </p>

          <ul className="space-y-3">
            {items.map((entry) => {
              const alt = entry.product
              return (
                <li
                  key={alt.barcode}
                  className="space-y-3 rounded-xl border border-border bg-card p-4"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                        {alt.image_url ? (
                          <img
                            src={alt.image_url}
                            alt={alt.name || alt.barcode}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Package className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <p className="font-semibold text-foreground">
                          {formatNullableValue(alt.name)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Brand: {formatNullableValue(alt.brand)} · Barcode{' '}
                          <span className="font-mono">{alt.barcode}</span>
                        </p>
                        {alt.categories?.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {alt.categories.map((cat) => (
                              <Badge key={cat} variant="outline" className="text-[11px]">
                                {cat}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button asChild variant="outline" size="sm" className="min-h-[44px]">
                        <Link to={`/compare?barcodes=${activeBarcode},${alt.barcode}`}>
                          <GitCompare className="h-4 w-4" aria-hidden="true" />
                          Compare
                        </Link>
                      </Button>
                      <Button asChild size="sm" className="min-h-[44px]">
                        <Link to={`/product/${alt.barcode}`}>View label</Link>
                      </Button>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border/80 bg-muted/30 px-3 py-2 text-sm text-foreground">
                    <span className="font-medium">Reason surfaced: </span>
                    {formatNullableValue(entry.reason)}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <LimitationsNotice />
    </div>
  )
}
