import { Flame, Scale } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  NOT_AVAILABLE_TEXT,
  formatNullableValue,
  formatNutritionBasis,
} from '@/utils/formatters'

const SNAPSHOT_METRICS = [
  { key: 'energy_kcal', label: 'Energy', unit: 'kcal' },
  { key: 'sugars_g', label: 'Total Sugars', unit: 'g' },
  { key: 'saturated_fat_g', label: 'Saturated Fat', unit: 'g' },
  { key: 'salt_g', label: 'Salt', unit: 'g' },
]

/**
 * Four-tile key nutrient snapshot inspired by scan-first food dossiers.
 * Always pairs values with measurement basis and displays "Not available" for nulls.
 */
export function NutrientSnapshotStrip({ nutrition }) {
  const basisLabel = formatNutritionBasis(nutrition?.basis)
  const hasBasis = Boolean(nutrition?.basis)

  return (
    <section aria-label="Key nutrient snapshot" className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
          <Flame className="h-4 w-4 text-primary" aria-hidden="true" />
          Key Nutrient Snapshot
        </h2>
        <Badge variant={hasBasis ? 'secondary' : 'outline'} className="gap-1 text-xs">
          <Scale className="h-3 w-3" aria-hidden="true" />
          {basisLabel}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SNAPSHOT_METRICS.map((metric) => {
          const formatted = formatNullableValue(nutrition?.[metric.key], metric.unit)
          const isMissing = formatted === NOT_AVAILABLE_TEXT

          return (
            <div
              key={metric.key}
              className="rounded-xl border border-border bg-card p-3.5 shadow-2xs"
            >
              <p className="text-xs font-medium text-muted-foreground">{metric.label}</p>
              <p
                className={`mt-1.5 text-lg tracking-tight ${
                  isMissing
                    ? 'text-sm italic text-muted-foreground'
                    : 'font-mono font-semibold tabular-nums text-foreground'
                }`}
              >
                {formatted}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {hasBasis ? basisLabel : NOT_AVAILABLE_TEXT}
              </p>
            </div>
          )
        })}
      </div>
    </section>
  )
}
