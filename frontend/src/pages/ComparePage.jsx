import { useId, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertTriangle, Plus, RefreshCw, Scale, X } from 'lucide-react'
import { LimitationsNotice } from '@/components/common/LimitationsNotice'
import { ComparisonTable } from '@/components/comparison/ComparisonTable'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useCompareProducts } from '@/hooks/useProductDiscovery'
import { MOCK_DISCOVERY_PRODUCTS } from '@/mocks/discoveryFixtures'
import { isUsingCompareMocks } from '@/services/productService'
import { validateBarcodeClient } from '@/utils/barcode'

const CATALOG_LIST = Object.values(MOCK_DISCOVERY_PRODUCTS)

function parseInitialBarcodes(searchParams) {
  const param = searchParams.get('barcodes')
  if (!param) return []
  return Array.from(
    new Set(
      param
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ).slice(0, 4)
}

export function ComparePage() {
  const [searchParams] = useSearchParams()
  const selectId = useId()
  const customInputId = useId()

  const [selectedBarcodes, setSelectedBarcodes] = useState(() => parseInitialBarcodes(searchParams))
  const [pickerBarcode, setPickerBarcode] = useState('8901234567890')
  const [customBarcode, setCustomBarcode] = useState('')
  const [selectionError, setSelectionError] = useState(null)

  const { data, isLoading, isError, error, refetch, isFetching } =
    useCompareProducts(selectedBarcodes)

  const addBarcode = (rawBarcode) => {
    setSelectionError(null)
    if (selectedBarcodes.length >= 4) {
      setSelectionError('You can compare at most 4 products at a time.')
      return
    }
    const validation = validateBarcodeClient(rawBarcode)
    if (!validation.valid) {
      setSelectionError(validation.error || 'Enter a valid retail barcode.')
      return
    }
    if (selectedBarcodes.includes(validation.barcode)) {
      setSelectionError(`Barcode ${validation.barcode} is already selected.`)
      return
    }
    setSelectedBarcodes((prev) => [...prev, validation.barcode])
  }

  const removeBarcode = (barcode) => {
    setSelectionError(null)
    setSelectedBarcodes((prev) => prev.filter((item) => item !== barcode))
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <Scale className="h-6 w-6 text-primary" aria-hidden="true" />
          Compare Products
        </h1>
        <p className="text-sm text-muted-foreground">
          Select 2 to 4 products measured on the same basis to compare nutrition, allergen
          declarations, and ingredient coverage side by side.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Choose 2–4 products ({selectedBarcodes.length}/4)
          </CardTitle>
          <CardDescription>
            Add products from the catalog or enter a barcode manually.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="flex gap-2">
              <label htmlFor={selectId} className="sr-only">
                Select product from catalog
              </label>
              <select
                id={selectId}
                value={pickerBarcode}
                onChange={(e) => setPickerBarcode(e.target.value)}
                className="min-h-[44px] flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {CATALOG_LIST.map((item) => (
                  <option key={item.barcode} value={item.barcode}>
                    {item.name} ({item.basis || 'no basis'})
                  </option>
                ))}
              </select>
              <Button
                type="button"
                disabled={selectedBarcodes.length >= 4}
                onClick={() => addBarcode(pickerBarcode)}
                className="min-h-[44px]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add
              </Button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                addBarcode(customBarcode)
                setCustomBarcode('')
              }}
              className="flex gap-2"
            >
              <label htmlFor={customInputId} className="sr-only">
                Enter barcode manually to compare
              </label>
              <input
                id={customInputId}
                type="text"
                inputMode="numeric"
                value={customBarcode}
                onChange={(e) => setCustomBarcode(e.target.value)}
                placeholder="Or enter barcode digits..."
                className="min-h-[44px] flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
              <Button
                type="submit"
                variant="outline"
                disabled={selectedBarcodes.length >= 4}
                className="min-h-[44px]"
              >
                Add barcode
              </Button>
            </form>
          </div>

          {selectionError && (
            <p role="alert" className="text-sm text-red-700">
              {selectionError}
            </p>
          )}

          {selectedBarcodes.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedBarcodes.map((code) => {
                const known = MOCK_DISCOVERY_PRODUCTS[code]
                return (
                  <Badge
                    key={code}
                    variant="secondary"
                    className="gap-1.5 py-1.5 pr-1.5 pl-3 text-xs"
                  >
                    <span>{known ? `${known.name} (${code})` : code}</span>
                    <button
                      type="button"
                      onClick={() => removeBarcode(code)}
                      aria-label={`Remove ${known ? known.name : code}`}
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-muted-foreground/20"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </Badge>
                )
              })}
            </div>
          )}

          {isUsingCompareMocks() ? (
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
              <span>Quick mock comparisons:</span>
              <button
                type="button"
                onClick={() => {
                  setSelectionError(null)
                  setSelectedBarcodes(['8901234567890', '8901234567821'])
                }}
                className="min-h-[36px] rounded-md border border-border bg-muted/40 px-2.5 py-1 font-medium text-foreground hover:bg-accent"
              >
                Comparable cereals (with missing nutrients)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectionError(null)
                  setSelectedBarcodes(['8901234567890', '8901234567852'])
                }}
                className="min-h-[36px] rounded-md border border-border bg-muted/40 px-2.5 py-1 font-medium text-foreground hover:bg-accent"
              >
                Incompatible basis (100g vs 100ml)
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
              <span>Quick live API test:</span>
              <button
                type="button"
                onClick={() => {
                  setSelectionError(null)
                  setSelectedBarcodes(['3017620422003', '5449000000996'])
                }}
                className="min-h-[44px] rounded-md border border-border bg-muted/40 px-2.5 py-1 font-medium text-foreground hover:bg-accent"
              >
                Live category mismatch demo (3017620422003 vs 5449000000996)
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedBarcodes.length < 2 && (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            Select at least 2 products (up to 4) above to run a comparison.
          </CardContent>
        </Card>
      )}

      {selectedBarcodes.length >= 2 && isLoading && (
        <div className="h-56 animate-pulse rounded-xl bg-muted" aria-label="Comparing products" />
      )}

      {selectedBarcodes.length >= 2 && !isLoading && isError && (
        <Card className="border-red-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-900">
              <AlertTriangle className="h-5 w-5 text-red-700" aria-hidden="true" />
              Unable to Compare Products
            </CardTitle>
            <CardDescription>
              {error?.error?.message || 'Could not compare the selected products.'}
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
              Retry comparison
            </Button>
          </CardContent>
        </Card>
      )}

      {selectedBarcodes.length >= 2 && !isLoading && !isError && data && !data.comparable && (
        <Card role="alert" className="border-2 border-amber-400 bg-amber-50/70">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-950">
              <AlertTriangle className="h-5 w-5 text-amber-700" aria-hidden="true" />
              Products Not Comparable
            </CardTitle>
            <CardDescription className="text-amber-950">
              {data.reason ||
                'Selected products cannot be compared on a single standardized measurement basis.'}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {selectedBarcodes.length >= 2 && !isLoading && !isError && data?.comparable && (
        <ComparisonTable comparison={data} barcodes={selectedBarcodes} />
      )}

      <LimitationsNotice />
    </div>
  )
}
