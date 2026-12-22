import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  FilePlus2,
  RefreshCw,
  SearchX,
} from 'lucide-react'
import { AiExplanationPanel } from '@/components/analysis/AiExplanationPanel'
import { AllergenFindingsSection } from '@/components/analysis/AllergenFindingsSection'
import { AssessmentStatusCard } from '@/components/analysis/AssessmentStatusCard'
import { DataQualityPanel } from '@/components/analysis/DataQualityPanel'
import { IngredientFindingsSection } from '@/components/analysis/IngredientFindingsSection'
import { NutritionFindingsSection } from '@/components/analysis/NutritionFindingsSection'
import { PersonalCompatibilitySection } from '@/components/analysis/PersonalCompatibilitySection'
import { ProcessingClassificationCard } from '@/components/analysis/ProcessingClassificationCard'
import { LimitationsNotice } from '@/components/common/LimitationsNotice'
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
import {
  useProductAnalysis,
  useProductExplanation,
} from '@/hooks/useProductAnalysis'
import { NOT_AVAILABLE_TEXT } from '@/utils/formatters'

function AnalysisLoadingSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading product analysis">
      <div className="h-14 animate-pulse rounded-lg bg-muted" />
      <div className="h-36 animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    </div>
  )
}

export function ProductAnalysisPage() {
  const { barcode } = useParams()
  const {
    data: analysis,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useProductAnalysis(barcode)
  const { data: productRecord } = useProduct(barcode)
  const { data: explanationData, isError: isExplanationError } =
    useProductExplanation(barcode)

  const errorCode = error?.error?.code
  const errorMessage = error?.error?.message

  return (
    <div className="space-y-6" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-muted-foreground">Barcode {barcode}</p>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {productRecord?.product?.name || 'Product Intelligence Analysis'}
          </h1>
          {productRecord?.product && (
            <p className="text-sm text-muted-foreground">
              Brand: {productRecord.product.brand || NOT_AVAILABLE_TEXT}
            </p>
          )}
        </div>

        <Button asChild variant="outline" className="min-h-[44px]">
          <Link to={`/product/${barcode}`}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Product Label
          </Link>
        </Button>
      </div>

      {isLoading && <AnalysisLoadingSkeleton />}

      {!isLoading && isError && errorCode === 'invalid_barcode' && (
        <Card className="mx-auto max-w-2xl border-red-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-900">
              <AlertTriangle className="h-5 w-5 text-red-700" aria-hidden="true" />
              Invalid Barcode
            </CardTitle>
            <CardDescription>{errorMessage}</CardDescription>
          </CardHeader>
          <CardContent>
            <ManualBarcodeForm initialValue={barcode || ''} />
          </CardContent>
        </Card>
      )}

      {!isLoading && isError && errorCode === 'product_not_found' && (
        <Card className="mx-auto max-w-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SearchX className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              Product Analysis Not Found
            </CardTitle>
            <CardDescription>
              No product record was found for barcode{' '}
              <span className="font-mono font-medium text-foreground">{barcode}</span>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="min-h-[44px]">
                <Link to={`/submit?barcode=${encodeURIComponent(barcode || '')}`}>
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  Submit Missing Product
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="min-h-[44px]">
                <Link to="/scanner">Scan another barcode</Link>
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
                Unable to Load Analysis ({errorCode || 'error'})
              </CardTitle>
              <CardDescription>
                {errorMessage || 'An unexpected error occurred while fetching product analysis.'}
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
                Retry analysis
              </Button>
              <Button asChild variant="outline" className="min-h-[44px]">
                <Link to="/scanner">Enter another barcode</Link>
              </Button>
            </CardContent>
          </Card>
        )}

      {!isLoading && !isError && analysis && (
        <>
          <nav
            aria-label="Analysis dossier sections"
            className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card p-2 text-xs shadow-2xs"
          >
            {[
              { href: '#section-assessment', label: 'Assessment & Rules' },
              { href: '#section-quality', label: 'Data Quality' },
              { href: '#section-nutrition', label: 'Nutrition' },
              { href: '#section-allergens', label: 'Allergens' },
              { href: '#section-ingredients', label: 'Ingredients' },
              { href: '#section-processing', label: 'Processing' },
              { href: '#section-personal', label: 'Personal Check' },
            ].map((anchor) => (
              <a
                key={anchor.href}
                href={anchor.href}
                className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-1.5 font-medium text-foreground/80 transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                {anchor.label}
              </a>
            ))}
          </nav>

          {productRecord && (
            <SourceFreshnessBanner
              status={productRecord.status}
              freshnessWarning={productRecord.freshness_warning}
              source={productRecord.source}
              dataQuality={productRecord.data_quality}
            />
          )}

          <div id="section-assessment">
            <AssessmentStatusCard
              assessment={analysis.assessment}
              ruleVersions={analysis.rule_versions}
            />
          </div>

          {!isExplanationError && <AiExplanationPanel explanation={explanationData} />}

          <div id="section-quality">
            <DataQualityPanel dataQuality={analysis.data_quality} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div id="section-nutrition">
              <NutritionFindingsSection
                nutrition={analysis.nutrition}
                ruleVersion={analysis.rule_versions?.nutrition}
              />
            </div>
            <div id="section-allergens">
              <AllergenFindingsSection
                allergens={analysis.allergens}
                ruleVersion={analysis.rule_versions?.allergens}
              />
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div id="section-ingredients">
              <IngredientFindingsSection
                ingredients={analysis.ingredients}
                ruleVersion={analysis.rule_versions?.ingredients}
              />
            </div>
            <div id="section-processing">
              <ProcessingClassificationCard
                processing={analysis.processing}
                ruleVersion={analysis.rule_versions?.processing}
              />
            </div>
          </div>

          <div id="section-personal">
            <PersonalCompatibilitySection personalization={analysis.personalization} />
          </div>

          <LimitationsNotice />
        </>
      )}
    </div>
  )
}
