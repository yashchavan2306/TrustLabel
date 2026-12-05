import { AlertCircle } from 'lucide-react'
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
  formatNullableValue,
  formatNutritionBasis,
} from '@/utils/formatters'

const NUTRITION_ROWS = [
  { key: 'energy_kcal', label: 'Energy', unit: 'kcal' },
  { key: 'carbohydrates_g', label: 'Carbohydrates', unit: 'g' },
  { key: 'sugars_g', label: 'Total Sugars', unit: 'g' },
  { key: 'fat_g', label: 'Total Fat', unit: 'g' },
  { key: 'saturated_fat_g', label: 'Saturated Fat', unit: 'g' },
  { key: 'protein_g', label: 'Protein', unit: 'g' },
  { key: 'fibre_g', label: 'Dietary Fibre', unit: 'g' },
  { key: 'sodium_mg', label: 'Sodium', unit: 'mg' },
  { key: 'salt_g', label: 'Salt', unit: 'g' },
]

export function NutritionTable({ nutrition }) {
  const basisLabel = formatNutritionBasis(nutrition?.basis)
  const hasBasis = Boolean(nutrition?.basis)

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Nutrition Facts</CardTitle>
            <CardDescription>
              Measurement basis: <strong className="text-foreground">{basisLabel}</strong>
            </CardDescription>
          </div>
          <Badge variant={hasBasis ? 'secondary' : 'outline'}>{basisLabel}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {!hasBasis && (
          <div className="flex items-start gap-2 rounded-md border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Nutrition measurement basis is not available for this record. Missing nutrients
              are displayed as &ldquo;Not available&rdquo; and are never treated as zero.
            </span>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                <th scope="col" className="py-2 pr-4 font-medium">
                  Nutrient
                </th>
                <th scope="col" className="py-2 px-2 font-medium">
                  Basis
                </th>
                <th scope="col" className="py-2 pl-4 text-right font-medium">
                  Value
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {NUTRITION_ROWS.map((row) => {
                const rawVal = nutrition?.[row.key]
                const formatted = formatNullableValue(rawVal, row.unit)
                const isMissing = formatted === NOT_AVAILABLE_TEXT
                return (
                  <tr key={row.key}>
                    <td className="py-2.5 pr-4 font-medium text-foreground">{row.label}</td>
                    <td className="py-2.5 px-2 text-xs text-muted-foreground">
                      {hasBasis ? basisLabel : NOT_AVAILABLE_TEXT}
                    </td>
                    <td
                      className={`py-2.5 pl-4 text-right ${
                        isMissing
                          ? 'italic text-muted-foreground'
                          : 'font-mono font-medium text-foreground'
                      }`}
                    >
                      {formatted}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
