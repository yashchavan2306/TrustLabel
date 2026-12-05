import { HelpCircle, ListChecks } from 'lucide-react'
import { WhyThisAppeared } from '@/components/analysis/WhyThisAppeared'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { NOT_AVAILABLE_TEXT } from '@/utils/formatters'

function formatConfidence(confidence) {
  if (confidence === null || confidence === undefined || Number.isNaN(Number(confidence))) {
    return NOT_AVAILABLE_TEXT
  }
  return `${Math.round(Number(confidence) * 100)}%`
}

export function IngredientFindingsSection({ ingredients, ruleVersion }) {
  const confidenceText = formatConfidence(ingredients?.parser_confidence)
  const unmatchedTerms = ingredients?.unmatched_terms || []

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ListChecks className="h-5 w-5 text-primary" aria-hidden="true" />
              Ingredient Findings
            </CardTitle>
            <CardDescription>
              Parser confidence and ingredient terms that could not be matched to the reference
              catalog.
            </CardDescription>
          </div>
          <Badge variant="outline" className="font-mono">
            Rule v{ruleVersion || NOT_AVAILABLE_TEXT}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm">
          <span className="font-medium text-foreground">Parser confidence</span>
          <span
            className={
              confidenceText === NOT_AVAILABLE_TEXT
                ? 'italic text-muted-foreground'
                : 'font-mono font-semibold text-foreground'
            }
          >
            {confidenceText}
          </span>
        </div>

        <WhyThisAppeared
          value={
            confidenceText === NOT_AVAILABLE_TEXT
              ? NOT_AVAILABLE_TEXT
              : `Parser confidence ${confidenceText}`
          }
          threshold={NOT_AVAILABLE_TEXT}
          source="Ingredient text parser & reference dictionary"
          ruleVersion={ruleVersion}
          evidence={
            unmatchedTerms.length > 0
              ? [`Unmatched terms preserved: ${unmatchedTerms.join(', ')}`]
              : confidenceText === NOT_AVAILABLE_TEXT
                ? ['Ingredient source text was not available for parsing']
                : ['All parsed terms matched entries in the ingredient reference catalog']
          }
        />

        <div className="space-y-2.5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Unmatched terms ({unmatchedTerms.length})
          </p>

          {unmatchedTerms.length > 0 ? (
            <div className="space-y-2.5">
              {unmatchedTerms.map((term, idx) => (
                <div
                  key={`${term}-${idx}`}
                  className="space-y-2 rounded-lg border border-amber-300 bg-amber-50/50 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">{term}</span>
                    <Badge
                      variant="outline"
                      className="gap-1 border-amber-400 bg-amber-50 text-amber-950"
                    >
                      <HelpCircle className="h-3 w-3 text-amber-700" aria-hidden="true" />
                      Unmatched term
                    </Badge>
                  </div>

                  <WhyThisAppeared
                    value={term}
                    threshold={NOT_AVAILABLE_TEXT}
                    source="Ingredient label text"
                    ruleVersion={ruleVersion}
                    evidence={[
                      `"${term}" did not match an entry in the deterministic ingredient dictionary and was kept visible.`,
                    ]}
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {confidenceText === NOT_AVAILABLE_TEXT
                ? `Unmatched terms: ${NOT_AVAILABLE_TEXT}`
                : 'No unmatched ingredient terms reported.'}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
