import { useParams } from 'react-router-dom'
import { RouteStubPage } from '@/components/common/RouteStubPage'

export function ProductDetailsPage() {
  const { barcode } = useParams()
  return (
    <RouteStubPage
      routeLabel={`Product · ${barcode}`}
      title="Product Details"
      description={`Product record view for barcode ${barcode}. Normalized nutrition, ingredients, allergens, and provenance will appear here.`}
    />
  )
}
