import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Package,
  RefreshCw,
  Search as SearchIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useProductSearch } from '@/hooks/useProductDiscovery'
import { isUsingProductMocks } from '@/services/productService'
import { formatNullableValue } from '@/utils/formatters'

const PAGE_SIZE = 4
const SAMPLE_QUERIES = ['flakes', 'chips', 'morning', 'beverage']

export function SearchPage() {
  const inputId = useId()
  const [queryInput, setQueryInput] = useState('')
  const [page, setPage] = useState(1)

  const debouncedQuery = useDebouncedValue(queryInput, 300)
  const trimmedQuery = debouncedQuery.trim()

  const { data, isLoading, isError, error, refetch, isFetching } = useProductSearch({
    query: trimmedQuery,
    page,
    pageSize: PAGE_SIZE,
  })

  const items = data?.items || []
  const total = data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const handleQueryChange = (nextValue) => {
    setQueryInput(nextValue)
    setPage(1)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <SearchIcon className="h-6 w-6 text-primary" aria-hidden="true" />
          Search Products
        </h1>
        <p className="text-sm text-muted-foreground">
          Search the product catalog by name, brand, category, or barcode.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Search catalog</CardTitle>
          <CardDescription>
            Results update automatically after you pause typing.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setPage(1)
            }}
          >
            <label htmlFor={inputId} className="sr-only">
              Search product name, brand, or barcode
            </label>
            <div className="relative flex items-center">
              <SearchIcon
                className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id={inputId}
                type="search"
                value={queryInput}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Search e.g. flakes, Morning Harvest, or 8901234567890"
                className="min-h-[44px] w-full rounded-md border border-input bg-background py-2 pr-3 pl-9 text-base text-foreground shadow-xs placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
            </div>
          </form>

          {isUsingProductMocks() && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Try mock search:</span>
              {SAMPLE_QUERIES.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => handleQueryChange(sample)}
                  className="min-h-[36px] rounded-md border border-border bg-muted/40 px-2.5 py-1 font-medium text-foreground hover:bg-accent"
                >
                  {sample}
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {!trimmedQuery && (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Start typing above to search packaged food products in the catalog.
          </CardContent>
        </Card>
      )}

      {trimmedQuery && isLoading && (
        <div className="space-y-3" aria-label="Searching products">
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
        </div>
      )}

      {trimmedQuery && !isLoading && isError && (
        <Card className="border-red-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-900">
              <AlertTriangle className="h-5 w-5 text-red-700" aria-hidden="true" />
              Search Failed
            </CardTitle>
            <CardDescription>
              {error?.error?.message || 'Unable to complete product search.'}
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
              Retry search
            </Button>
          </CardContent>
        </Card>
      )}

      {trimmedQuery && !isLoading && !isError && items.length === 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">No matching products found</CardTitle>
            <CardDescription>
              No catalog products matched &ldquo;{trimmedQuery}&rdquo;. Try another keyword or{' '}
              <Link to="/scanner" className="font-medium text-primary underline">
                scan a barcode
              </Link>
              .
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {trimmedQuery && !isLoading && !isError && items.length > 0 && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Showing {items.length} of {total} result{total === 1 ? '' : 's'} for &ldquo;
            {trimmedQuery}&rdquo;
          </p>

          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.barcode}
                className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name || item.barcode}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <p className="font-semibold text-foreground">
                      {formatNullableValue(item.name)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Brand: {formatNullableValue(item.brand)} · Barcode{' '}
                      <span className="font-mono">{item.barcode}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm" className="min-h-[44px]">
                    <Link to={`/product/${item.barcode}`}>View label</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="min-h-[44px]">
                    <Link to={`/alternatives?barcode=${item.barcode}`}>Alternatives</Link>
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
