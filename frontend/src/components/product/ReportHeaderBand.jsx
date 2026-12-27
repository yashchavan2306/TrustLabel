import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { NOT_AVAILABLE_TEXT } from '@/utils/formatters'
import { formatSourceName, formatUpdatedAgo } from '@/utils/statusMap'

function ProductThumbnail({ imageUrl, altText }) {
  const [imgFailed, setImgFailed] = useState(false)
  const sizeClass = 'h-[72px] w-[72px] tablet:h-24 tablet:w-24'

  if (imageUrl && !imgFailed) {
    return (
      <img
        src={imageUrl}
        alt={altText}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} shrink-0 rounded-thumb bg-card object-cover`}
      />
    )
  }

  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-thumb bg-thumb-amber text-ink`}
      aria-hidden="true"
    >
      <Package className="h-7 w-7" strokeWidth={2} />
    </span>
  )
}

/**
 * Full-bleed responsive navy header band for the Product Report (DESIGN.md section 7).
 * Uses a single semantic heading and responsive utility classes across mobile, tablet, and desktop.
 *
 * @param {{
 *   product: { barcode: string, name?: string | null, brand?: string | null, categories?: string[], image_url?: string | null },
 *   source?: { name?: string | null, fetched_at?: string | null },
 * }} props
 */
export function ReportHeaderBand({ product, source }) {
  const name = product?.name || NOT_AVAILABLE_TEXT
  const brand = product?.brand || NOT_AVAILABLE_TEXT
  const categories = (product?.categories || []).filter(Boolean)
  const sourceLabel = formatSourceName(source?.name)
  const updatedLabel = formatUpdatedAgo(source?.fetched_at)
  const compareHref = `/compare?barcodes=${encodeURIComponent(product?.barcode || '')}`

  return (
    <section
      data-report-header="responsive"
      className="w-full rounded-b-band bg-ink px-container-x-tablet pt-7 pb-[56px] text-card tablet:rounded-b-none tablet:px-0 tablet:pt-8 tablet:pb-[88px]"
    >
      <div className="tablet:mx-auto tablet:max-w-container tablet:px-container-x-tablet desktop:px-container-x">
        <Link
          to="/app"
          className="inline-flex min-h-touch-min items-center gap-1 rounded-button text-caption font-medium text-on-dark-muted hover:text-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo tablet:hidden"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          <span>Product</span>
        </Link>

        <nav
          aria-label="Breadcrumb"
          className="hidden text-caption text-on-dark-muted tablet:block"
        >
          <Link
            to="/app"
            className="rounded-sm hover:text-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo"
          >
            Home
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="text-on-dark-soft-strong">Product</span>
        </nav>

        <div className="mt-2 flex flex-col gap-4 tablet:mt-4 tablet:flex-row tablet:flex-wrap tablet:items-center tablet:justify-between tablet:gap-6">
          <div className="flex min-w-0 flex-1 items-start gap-3.5 tablet:items-center tablet:gap-5">
            <ProductThumbnail
              key={product?.image_url || product?.barcode}
              imageUrl={product?.image_url}
              altText={product?.name ? `${product.name} packaging` : 'Product packaging'}
            />

            <div className="min-w-0 space-y-1.5 tablet:space-y-2">
              <h1 className="font-heading text-report-mobile text-card tablet:text-report-desktop">
                {name}
              </h1>
              <p className="text-[13px] text-on-dark-muted tablet:text-body">
                <span>{brand}</span>
                {categories.length > 0 && (
                  <span className="hidden tablet:inline">
                    {' '}
                    · {categories.slice(0, 2).join(', ')}
                  </span>
                )}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <Chip variant="ink">{sourceLabel}</Chip>
                <Chip variant="ink">{updatedLabel}</Chip>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5 tablet:gap-3">
            <Button variant="onDark" asChild>
              <Link to={compareHref}>Add to compare</Link>
            </Button>
            <Button variant="primary" asChild>
              <Link to="/scan">Scan another</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
