import { Link, useParams } from 'react-router-dom'
import { AlertTriangle, FilePlus2, RefreshCw, SearchX } from 'lucide-react'
import { ReportHeaderBand } from '@/components/product/ReportHeaderBand'
import {
  ReportAllergensCard,
  ReportDataQualityCard,
  ReportIngredientsCard,
  ReportNutritionCard,
  ReportPersonalCard,
  ReportSnapshotTiles,
} from '@/components/product/ReportSections'
import { ManualBarcodeForm } from '@/components/scanner/ManualBarcodeForm'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusNotice } from '@/components/ui/status-notice'
import { useAuth } from '@/hooks/useAuth'
import { useProduct } from '@/hooks/useProduct'
import { useProductAnalysis } from '@/hooks/useProductAnalysis'
import { formatTimestamp } from '@/utils/formatters'

function ReportLoadingState() {
  return (
    <div className="w-full" aria-label="Loading product report">
      <div className="w-full rounded-b-band bg-ink px-container-x-tablet pt-8 pb-[56px] tablet:rounded-b-none tablet:pb-[88px]">
        <div className="mx-auto max-w-container space-y-3 desktop:px-container-x">
          <Skeleton variant="text" className="h-4 w-32 bg-ink-2" />
          <Skeleton variant="text" className="h-8 w-64 bg-ink-2" />
          <Skeleton variant="text" className="h-4 w-48 bg-ink-2" />
        </div>
      </div>

      <div className="mx-auto max-w-container px-container-x-tablet pb-8 desktop:px-container-x">
        <div className="-mt-[28px] grid grid-cols-2 gap-3 tablet:-mt-[56px] tablet:gap-gap-tile desktop:grid-cols-4">
          <Skeleton variant="tile" />
          <Skeleton variant="tile" />
          <Skeleton variant="tile" />
          <Skeleton variant="tile" />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-gap-stack desktop:grid-cols-[1.15fr_1fr] desktop:gap-8">
          <Skeleton variant="card" className="h-72" />
          <Skeleton variant="card" className="h-72" />
        </div>
      </div>
    </div>
  )
}

/**
 * Unified Product Report page at `/product/:barcode` combining product label data
 * and rule-based analysis findings per DESIGN.md sections 7 and 8.
 */
export function ProductDetailsPage() {
  const { barcode } = useParams()
  const { isAuthenticated } = useAuth()
  const productQuery = useProduct(barcode)
  const analysisQuery = useProductAnalysis(barcode)

  const isLoading = productQuery.isLoading
  const isError = productQuery.isError
  const error = productQuery.error
  const errorCode = error?.error?.code
  const errorMessage = error?.error?.message
  const productData = productQuery.data
  const analysisData = analysisQuery.data

  const handleRetry = () => {
    productQuery.refetch()
    analysisQuery.refetch()
  }

  return (
    <div className="w-full" aria-live="polite">
      {isLoading && <ReportLoadingState />}

      {!isLoading && isError && errorCode === 'invalid_barcode' && (
        <div className="mx-auto max-w-2xl px-container-x-tablet py-8 desktop:px-container-x">
          <StatusNotice
            variant="coral"
            icon={AlertTriangle}
            title="Invalid Barcode"
            description={errorMessage}
          />
          <Card className="mt-6">
            <ManualBarcodeForm initialValue={barcode || ''} />
          </Card>
        </div>
      )}

      {!isLoading && isError && errorCode === 'product_not_found' && (
        <div className="mx-auto max-w-2xl px-container-x-tablet py-8 desktop:px-container-x">
          <Card className="gap-5">
            <div className="flex items-start gap-3">
              <SearchX className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
              <div className="space-y-1">
                <h1 className="font-heading text-report-mobile text-ink tablet:text-report-desktop">
                  Product Not Found
                </h1>
                <p className="text-body text-text-2">
                  Barcode <span className="font-mono font-medium text-ink">{barcode}</span> was not
                  found in Open Food Facts or our local catalog.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button variant="primary" asChild>
                <Link to={`/submit?barcode=${encodeURIComponent(barcode || '')}`}>
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  Submit Missing Product
                </Link>
              </Button>
              <Button variant="secondary" asChild>
                <Link to="/scan">Try another barcode</Link>
              </Button>
            </div>

            <div className="border-t border-divider pt-4">
              <ManualBarcodeForm />
            </div>
          </Card>
        </div>
      )}

      {!isLoading &&
        isError &&
        errorCode !== 'invalid_barcode' &&
        errorCode !== 'product_not_found' && (
          <div className="mx-auto max-w-2xl px-container-x-tablet py-8 desktop:px-container-x">
            <Card className="gap-4">
              <StatusNotice
                variant="coral"
                icon={AlertTriangle}
                title={`Unable to Retrieve Product (${errorCode || 'error'})`}
                description={
                  errorMessage || 'An unexpected error occurred while fetching product details.'
                }
              />
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleRetry}
                  disabled={productQuery.isFetching}
                >
                  <RefreshCw
                    className={`h-4 w-4 ${productQuery.isFetching ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  Retry lookup
                </Button>
                <Button variant="secondary" asChild>
                  <Link to="/scan">Enter another barcode</Link>
                </Button>
              </div>
            </Card>
          </div>
        )}

      {!isLoading && !isError && productData && (
        <>
          <ReportHeaderBand product={productData.product} source={productData.source} />

          <div className="mx-auto max-w-container px-container-x-tablet pb-8 desktop:px-container-x">
            <ReportSnapshotTiles product={productData.product} analysis={analysisData} />

            {productData.status === 'stale' && (
              <div className="mt-6">
                <StatusNotice
                  variant="amber"
                  title="Stale cached data"
                  description={
                    productData.freshness_warning ||
                    'Showing cached product label data because the upstream source is temporarily unavailable.'
                  }
                >
                  <p className="text-caption">
                    Last fetched: {formatTimestamp(productData.source?.fetched_at)}
                  </p>
                </StatusNotice>
              </div>
            )}

            {analysisQuery.isError && (
              <div className="mt-6">
                <StatusNotice
                  variant="amber"
                  title="Analysis rules unavailable"
                  description="Label details are shown below, while rule-based analysis could not be loaded."
                  action={
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => analysisQuery.refetch()}
                    >
                      Retry analysis
                    </Button>
                  }
                />
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-gap-stack desktop:grid-cols-[1.15fr_1fr] desktop:items-start desktop:gap-8">
              <div className="contents desktop:flex desktop:flex-col desktop:gap-gap-stack">
                <ReportNutritionCard
                  nutrition={productData.product?.nutrition}
                  analysisNutrition={analysisData?.nutrition}
                  ruleVersion={analysisData?.rule_versions?.nutrition}
                />
                <ReportIngredientsCard
                  ingredients={productData.product?.ingredients}
                  analysisIngredients={analysisData?.ingredients}
                  processing={analysisData?.processing}
                />
              </div>

              <div className="contents desktop:flex desktop:flex-col desktop:gap-gap-stack">
                <ReportAllergensCard
                  allergens={productData.product?.allergens}
                  analysisAllergens={analysisData?.allergens}
                />
                <ReportPersonalCard
                  isAuthenticated={isAuthenticated}
                  personalization={analysisData?.personalization}
                />
                <ReportDataQualityCard
                  dataQuality={analysisData?.data_quality || productData.data_quality}
                  assessment={analysisData?.assessment}
                  ruleVersions={analysisData?.rule_versions}
                />
              </div>
            </div>

            <p className="mt-6 text-caption text-muted">
              Information from label data. Not medical advice or a safety guarantee. Missing data is
              not zero.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
