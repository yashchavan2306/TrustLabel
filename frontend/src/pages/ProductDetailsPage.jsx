import { Link, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowRight, FilePlus2, RefreshCw, SearchX } from 'lucide-react'
import { AllergensPanel } from '@/components/allergens/AllergensPanel'
import { LimitationsNotice } from '@/components/common/LimitationsNotice'
import { IngredientsPanel } from '@/components/ingredients/IngredientsPanel'
import { NutrientSnapshotStrip } from '@/components/nutrition/NutrientSnapshotStrip'
import { NutritionTable } from '@/components/nutrition/NutritionTable'
import { ProductHeaderCard } from '@/components/product/ProductHeaderCard'
import { SourceFreshnessBanner } from '@/components/product/SourceFreshnessBanner'
import { ManualBarcodeForm } from '@/components/scanner/ManualBarcodeForm'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useProduct } from '@/hooks/useProduct'

function ProductLoadingSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading product details">
      <div className="h-14 animate-pulse rounded-lg bg-muted" />
      <div className="h-48 animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    </div>
  )
}

export function ProductDetailsPage() {
  const { barcode } = useParams()
  const { data, isLoading, isError, error, refetch, isFetching } = useProduct(barcode)

  const errorCode = error?.error?.code
  const errorMessage = error?.error?.message

  return (
    <div className="space-y-6" aria-live="polite">
      {isLoading && <ProductLoadingSkeleton />}

      {!isLoading && isError && errorCode === 'invalid_barcode' && (
        <Card className="mx-auto max-w-2xl border-red-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-900">
              <AlertTriangle className="h-5 w-5 text-red-700" aria-hidden="true" />
              Invalid Barcode
            </CardTitle>
            <CardDescription>{errorMessage}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ManualBarcodeForm initialValue={barcode || ''} />
          </CardContent>
        </Card>
      )}

      {!isLoading && isError && errorCode === 'product_not_found' && (
        <Card className="mx-auto max-w-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SearchX className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              Product Not Found
            </CardTitle>
            <CardDescription>
              Barcode <span className="font-mono font-medium text-foreground">{barcode}</span> was
              not found in Open Food Facts or our local catalog.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="min-h-[44px]">
                <Link to={`/submit?barcode=${encodeURIComponent(barcode || '')}`}>
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  Submit Missing Product
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="min-h-[44px]">
                <Link to="/scanner">Try another barcode</Link>
              </Button>
            </div>
            <div className="border-t border-border pt-4">
              <ManualBarcodeForm />
            </div>
          </CardContent>
        </Card>
      )}

      {!isLoading &&
        isError &&
        errorCode !== 'invalid_barcode' &&
        errorCode !== 'product_not_found' && (
          <Card className="mx-auto max-w-2xl border-red-300">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-900">
                <AlertTriangle className="h-5 w-5 text-red-700" aria-hidden="true" />
                Unable to Retrieve Product ({errorCode || 'error'})
              </CardTitle>
              <CardDescription>
                {errorMessage || 'An unexpected error occurred while fetching product details.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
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
                Retry lookup
              </Button>
              <Button asChild variant="outline" className="min-h-[44px]">
                <Link to="/scanner">Enter another barcode</Link>
              </Button>
            </CardContent>
          </Card>
        )}

      {!isLoading && !isError && data && (
        <>
          <SourceFreshnessBanner
            status={data.status}
            freshnessWarning={data.freshness_warning}
            source={data.source}
            dataQuality={data.data_quality}
          />

          <ProductHeaderCard product={data.product} />

          <NutrientSnapshotStrip nutrition={data.product.nutrition} />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-secondary/45 px-4 py-3.5">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-foreground">
                Inspect deterministic rule dossier
              </p>
              <p className="text-xs text-muted-foreground">
                Threshold checks, processing indicators, data quality gaps, and rule versions.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" className="min-h-[44px]">
                <Link to={`/alternatives?barcode=${encodeURIComponent(data.product.barcode)}`}>
                  Alternatives
                </Link>
              </Button>
              <Button asChild className="min-h-[44px]">
                <Link to={`/product/${data.product.barcode}/analysis`}>
                  View Intelligence Analysis
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>

          <AllergensPanel allergens={data.product.allergens} />

          <div className="grid gap-6 lg:grid-cols-2">
            <NutritionTable nutrition={data.product.nutrition} />
            <IngredientsPanel ingredients={data.product.ingredients} />
          </div>

          <LimitationsNotice />
        </>
      )}
    </div>
  )
}
