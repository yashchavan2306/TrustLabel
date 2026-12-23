import { Activity } from 'lucide-react'
import { WhyThisAppeared } from '@/components/analysis/WhyThisAppeared'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NOT_AVAILABLE_TEXT, formatNullableValue, formatNutritionBasis } from '@/utils/formatters'

const NUTRIENT_LABELS = {
  energy_kcal: 'Energy',
  carbohydrates_g: 'Carbohydrates',
  sugars_g: 'Total Sugars',
  fat_g: 'Total Fat',
  saturated_fat_g: 'Saturated Fat',
  protein_g: 'Protein',
  fibre_g: 'Dietary Fibre',
  sodium_mg: 'Sodium',
  salt_g: 'Salt',
}

const STATUS_META = {
  above_threshold: {
    label: 'Above threshold',
    variant: 'destructive',
    className: '',
  },
  within_threshold: {
    label: 'Within threshold',
    variant: 'secondary',
    className: '',
  },
  within_reference: {
    label: 'Within threshold',
    variant: 'secondary',
    className: '',
  },
  below_threshold: {
    label: 'Below threshold',
    variant: 'secondary',
    className: '',
  },
  not_available: {
    label: 'Not available',
    variant: 'outline',
    className: 'border-amber-400 bg-amber-50 text-amber-950',
  },
  insufficient_data: {
    label: 'Insufficient data',
    variant: 'outline',
    className: 'border-amber-400 bg-amber-50 text-amber-950',
  },
}

function getFieldLabel(field) {
  if (!field) return NOT_AVAILABLE_TEXT
  if (NUTRIENT_LABELS[field]) return NUTRIENT_LABELS[field]
  return String(field).replace(/_/g, ' ')
}

export function NutritionFindingsSection({ nutrition, ruleVersion }) {
  const findings = nutrition?.findings || []

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" aria-hidden="true" />
              Nutrition Findings
            </CardTitle>
            <CardDescription>
              Nutrient values checked against configured reference thresholds by measurement basis.
            </CardDescription>
          </div>
          <Badge variant="outline" className="font-mono">
            Rule v{ruleVersion || NOT_AVAILABLE_TEXT}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {findings.length === 0 ? (
          <p className="rounded-lg border border-border bg-muted/40 p-4 text-sm italic text-muted-foreground">
            Nutrition findings: {NOT_AVAILABLE_TEXT}. Insufficient nutrient or basis data was
            present to evaluate thresholds.
          </p>
        ) : (
          <div className="space-y-3">
            {findings.map((finding, idx) => {
              const statusInfo = STATUS_META[finding.status] || {
                label: finding.status || NOT_AVAILABLE_TEXT,
                variant: 'outline',
                className: '',
              }
              const unit = finding.unit || ''
              const basisLabel = formatNutritionBasis(finding.basis)
              const formattedValue = formatNullableValue(finding.value, unit)
              const thresholdText = finding.threshold
                ? `${formatNullableValue(finding.threshold.value, unit)} (${finding.threshold.source || NOT_AVAILABLE_TEXT} v${finding.threshold.version || NOT_AVAILABLE_TEXT})`
                : NOT_AVAILABLE_TEXT

              return (
                <div
                  key={`${finding.field}-${idx}`}
                  className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        {getFieldLabel(finding.field)}
                      </h3>
                      <p className="mt-0.5 text-sm text-foreground">
                        Measured:{' '}
                        <span
                          className={
                            formattedValue === NOT_AVAILABLE_TEXT
                              ? 'italic text-muted-foreground'
                              : 'font-mono font-semibold tabular-nums'
                          }
                        >
                          {formattedValue}
                        </span>{' '}
                        <span className="text-xs text-muted-foreground">({basisLabel})</span>
                      </p>
                    </div>
                    <Badge variant={statusInfo.variant} className={statusInfo.className}>
                      {statusInfo.label}
                    </Badge>
                  </div>

                  {finding.value !== null &&
                    finding.value !== undefined &&
                    finding.threshold?.value > 0 && (
                      <div className="space-y-1">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full ${
                              finding.status === 'above_threshold' ? 'bg-destructive' : 'bg-primary'
                            }`}
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(
                                  6,
                                  Math.round(
                                    (Number(finding.value) / Number(finding.threshold.value)) * 50,
                                  ),
                                ),
                              )}%`,
                            }}
                          />
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Reference threshold: {formatNullableValue(finding.threshold.value, unit)}{' '}
                          ({basisLabel})
                        </p>
                      </div>
                    )}

                  <p className="text-xs text-muted-foreground">
                    Threshold source:{' '}
                    <span className="font-medium text-foreground">
                      {finding.threshold?.source || NOT_AVAILABLE_TEXT}
                    </span>{' '}
                    · Threshold version:{' '}
                    <span className="font-mono text-foreground">
                      {finding.threshold?.version || NOT_AVAILABLE_TEXT}
                    </span>
                  </p>

                  {finding.explanation && (
                    <p className="text-sm text-muted-foreground">{finding.explanation}</p>
                  )}

                  <WhyThisAppeared
                    value={
                      formattedValue === NOT_AVAILABLE_TEXT
                        ? NOT_AVAILABLE_TEXT
                        : `${formattedValue} (${basisLabel})`
                    }
                    threshold={thresholdText}
                    source={finding.threshold?.source}
                    ruleVersion={ruleVersion}
                    evidence={finding.explanation ? [finding.explanation] : []}
                  />
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
