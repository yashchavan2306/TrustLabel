import { useParams } from 'react-router-dom'
import { RouteStubPage } from '@/components/common/RouteStubPage'

export function ProductAnalysisPage() {
  const { barcode } = useParams()
  return (
    <RouteStubPage
      routeLabel={`Analysis · ${barcode}`}
      title="Product Intelligence Analysis"
      description={`Deterministic nutrition, ingredient, allergen, processing, and data-quality analysis for barcode ${barcode}.`}
    />
  )
}
