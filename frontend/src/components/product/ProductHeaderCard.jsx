import { useState } from 'react'
import { ImageOff, Package } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { formatNullableValue } from '@/utils/formatters'

export function ProductHeaderCard({ product }) {
  const [imageFailed, setImageFailed] = useState(false)
  const hasImage = Boolean(product.image_url) && !imageFailed
  const displayName = formatNullableValue(product.name)
  const displayBrand = formatNullableValue(product.brand)

  return (
    <Card>
      <CardContent className="flex flex-col gap-6 pt-6 sm:flex-row sm:items-start">
        <div className="flex h-40 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40 sm:w-40">
          {hasImage ? (
            <img
              src={product.image_url}
              alt={product.name ? `${product.name} product packaging` : 'Packaged food product'}
              onError={() => setImageFailed(true)}
              className="h-full w-full object-contain p-2"
            />
          ) : (
            <div className="flex flex-col items-center gap-1.5 px-3 text-center text-xs text-muted-foreground">
              {product.image_url ? (
                <ImageOff className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Package className="h-6 w-6" aria-hidden="true" />
              )}
              <span>Image not available</span>
            </div>
          )}
        </div>

        <div className="flex-1 space-y-3">
          <div>
            <p className="font-mono text-xs text-muted-foreground">
              Barcode: {product.barcode}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {displayName}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Brand:{' '}
              <span className="font-medium text-foreground">{displayBrand}</span>
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Categories
            </p>
            {product.categories && product.categories.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {product.categories.map((category) => (
                  <Badge key={category} variant="secondary">
                    {category}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-sm italic text-muted-foreground">Not available</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
