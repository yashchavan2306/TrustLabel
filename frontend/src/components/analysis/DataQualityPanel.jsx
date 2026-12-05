import { AlertCircle, CheckCircle2, Database } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  NOT_AVAILABLE_TEXT,
  formatMissingFieldPlainLanguage,
} from '@/utils/formatters'

const QUALITY_STATUS_META = {
  complete: {
    label: 'Complete label fields',
    variant: 'secondary',
    description:
      'All core fields expected by the rule engine were present in the source product record.',
  },
  partial: {
    label: 'Partial label fields',
    variant: 'outline',
    description:
      'Some label fields are missing. Missing nutrients or allergen declarations are never treated as zero or absent.',
  },
  poor: {
    label: 'Limited label fields',
    variant: 'destructive',
    description:
      'Key label fields are missing from this record, limiting which rules could be evaluated.',
  },
}

export function DataQualityPanel({ dataQuality }) {
  const statusKey = dataQuality?.status
  const statusMeta = QUALITY_STATUS_META[statusKey] || {
    label: statusKey ? String(statusKey) : NOT_AVAILABLE_TEXT,
    variant: 'outline',
    description: 'Data quality completeness could not be determined for this record.',
  }
  const missingFields = dataQuality?.missing_fields || []

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5 text-primary" aria-hidden="true" />
              Data Quality & Missing Fields
            </CardTitle>
            <CardDescription>{statusMeta.description}</CardDescription>
          </div>
          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {missingFields.length === 0 ? (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-sm text-foreground">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>No missing label fields reported in this analysis record.</span>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Missing label fields ({missingFields.length})
            </p>
            <ul className="space-y-1.5 rounded-lg border border-amber-300 bg-amber-50/60 p-3 text-sm text-amber-950">
              {missingFields.map((fieldKey, idx) => (
                <li key={`${fieldKey}-${idx}`} className="flex items-start gap-2">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                  <span>{formatMissingFieldPlainLanguage(fieldKey)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
