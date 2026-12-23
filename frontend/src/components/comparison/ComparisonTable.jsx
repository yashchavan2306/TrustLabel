import { HelpCircle, ListChecks, Scale, ShieldAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  NOT_AVAILABLE_TEXT,
  formatNullableValue,
  formatNutritionBasis,
  formatTagLabel,
} from '@/utils/formatters'

function getProductColumnLabel(barcode, comparison) {
  const allergenMatch = comparison.allergen_findings?.find((a) => a.barcode === barcode)
  const ingredientMatch = comparison.ingredient_summary?.find((i) => i.barcode === barcode)
  return allergenMatch?.name || ingredientMatch?.name || barcode
}

export function ComparisonTable({ comparison, barcodes }) {
  const rows = comparison?.rows || []
  const differences = comparison?.differences || []
  const allergenFindings = comparison?.allergen_findings || []
  const ingredientSummary = comparison?.ingredient_summary || []
  const basisLabel = formatNutritionBasis(comparison?.basis)

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-primary" aria-hidden="true" />
                Nutrition Comparison
              </CardTitle>
              <CardDescription>
                Side-by-side values reported on a single normalized basis:{' '}
                <strong className="text-foreground">{basisLabel}</strong>.
              </CardDescription>
            </div>
            <Badge variant="secondary">{basisLabel}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Nutrient
                  </th>
                  <th scope="col" className="py-2.5 px-3 font-medium">
                    Basis
                  </th>
                  {barcodes.map((code) => (
                    <th key={code} scope="col" className="py-2.5 pl-4 text-right font-medium">
                      <div className="text-foreground">
                        {getProductColumnLabel(code, comparison)}
                      </div>
                      <div className="font-mono text-[11px] font-normal text-muted-foreground">
                        {code}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => (
                  <tr key={row.metric}>
                    <td className="py-2.5 pr-4 font-medium text-foreground">
                      {row.label}
                      {row.unit ? ` (${row.unit})` : ''}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-muted-foreground">{basisLabel}</td>
                    {barcodes.map((code) => {
                      const raw = row.values?.[code]
                      const formatted = formatNullableValue(raw, row.unit)
                      const missing = formatted === NOT_AVAILABLE_TEXT
                      return (
                        <td
                          key={`${row.metric}-${code}`}
                          className={`py-2.5 pl-4 text-right ${
                            missing
                              ? 'italic text-muted-foreground'
                              : 'font-mono font-medium text-foreground'
                          }`}
                        >
                          {formatted}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Key Label Differences</CardTitle>
          <CardDescription>
            Plain-language factual differences computed by deterministic backend rules.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {differences.length > 0 ? (
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-foreground">
              {differences.map((diff, idx) => (
                <li key={`${diff}-${idx}`}>{diff}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm italic text-muted-foreground">
              No numeric nutrient differences reported.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ShieldAlert className="h-5 w-5 text-primary" aria-hidden="true" />
              Allergen Findings (Per Product)
            </CardTitle>
            <CardDescription>
              Reported separately so missing allergen data cannot be mistaken for equivalence.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {allergenFindings.map((entry) => (
              <div
                key={entry.barcode}
                className="space-y-2 rounded-lg border border-border bg-muted/20 p-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">{entry.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{entry.barcode}</span>
                </div>

                {entry.unknown ? (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-amber-900">
                    <HelpCircle
                      className="h-3.5 w-3.5 shrink-0 text-amber-700"
                      aria-hidden="true"
                    />
                    Allergen information not available
                  </p>
                ) : null}

                {entry.findings?.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {entry.findings.map((finding, idx) => (
                      <Badge key={`${finding.allergen}-${idx}`} variant="outline">
                        {formatTagLabel(finding.allergen)}:{' '}
                        {String(finding.state).replace(/_/g, ' ')}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs italic text-muted-foreground">
                    {entry.unknown
                      ? 'No verified allergen declarations recorded.'
                      : 'No allergen findings declared in available label data.'}
                  </p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ListChecks className="h-5 w-5 text-primary" aria-hidden="true" />
              Ingredient Findings Summary
            </CardTitle>
            <CardDescription>
              Parser coverage and unmatched terms preserved per product.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {ingredientSummary.map((entry) => {
              const confidenceText =
                entry.parser_confidence === null || entry.parser_confidence === undefined
                  ? NOT_AVAILABLE_TEXT
                  : `${Math.round(entry.parser_confidence * 100)}%`

              return (
                <div
                  key={entry.barcode}
                  className="space-y-1.5 rounded-lg border border-border bg-muted/20 p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{entry.name}</span>
                    <Badge variant="outline" className="font-mono">
                      Confidence: {confidenceText}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Matched reference terms: {entry.matched_count ?? NOT_AVAILABLE_TEXT}
                  </p>
                  {entry.unmatched_terms?.length > 0 ? (
                    <p className="text-xs text-amber-900">
                      Unmatched terms: {entry.unmatched_terms.join(', ')}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Unmatched terms:{' '}
                      {entry.parser_confidence === null ? NOT_AVAILABLE_TEXT : 'None'}
                    </p>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
