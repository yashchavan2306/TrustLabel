import { AlertTriangle, CheckCircle2, Clock, Database, HelpCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatTimestamp } from '@/utils/formatters'

const QUALITY_META = {
  complete: { label: 'Data quality: Complete', variant: 'default', Icon: CheckCircle2 },
  partial: { label: 'Data quality: Partial', variant: 'secondary', Icon: HelpCircle },
  poor: { label: 'Data quality: Poor', variant: 'outline', Icon: AlertTriangle },
}

export function SourceFreshnessBanner({ status, freshnessWarning, source, dataQuality }) {
  const qualityKey = dataQuality?.status || 'partial'
  const quality = QUALITY_META[qualityKey] || QUALITY_META.partial
  const QualityIcon = quality.Icon
  const isStale = status === 'stale' || Boolean(freshnessWarning)
  const sourceLabel =
    source?.name === 'user_submission' ? 'Verified User Submission' : 'Open Food Facts'

  return (
    <div className="space-y-3">
      {isStale && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <div>
            <p className="font-semibold">Stale cached record</p>
            <p className="mt-0.5 text-xs leading-relaxed">
              {freshnessWarning ||
                'Showing previously cached product data because the upstream source could not be refreshed.'}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="flex items-center gap-1.5 font-medium text-foreground">
            <Database className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Source: {sourceLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Fetched: {formatTimestamp(source?.fetched_at)}
          </span>
          <span>Source updated: {formatTimestamp(source?.last_modified)}</span>
        </div>

        <Badge variant={quality.variant} className="gap-1">
          <QualityIcon className="h-3 w-3" aria-hidden="true" />
          {quality.label}
        </Badge>
      </div>
    </div>
  )
}
