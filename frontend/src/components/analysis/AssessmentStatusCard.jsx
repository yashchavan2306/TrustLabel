import { ClipboardCheck, Scale } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { NOT_AVAILABLE_TEXT, formatNullableValue } from '@/utils/formatters'

const RULE_LABELS = [
  { key: 'nutrition', label: 'Nutrition rules' },
  { key: 'ingredients', label: 'Ingredient rules' },
  { key: 'allergens', label: 'Allergen rules' },
  { key: 'processing', label: 'Processing rules' },
]

/**
 * Displays overall assessment status honestly without fabricated numerical scores,
 * star ratings, or traffic-light verdicts, alongside deterministic engine rule versions.
 */
export function AssessmentStatusCard({ assessment, ruleVersions }) {
  const status = assessment?.status || 'not_scored'
  const isNotScored = status === 'not_scored' || assessment?.score === null || assessment?.score === undefined
  const formattedScore = formatNullableValue(assessment?.score)

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-primary" aria-hidden="true" />
              Overall Assessment Status
            </CardTitle>
            <CardDescription>
              Deterministic rule-based summary from available label fields.
            </CardDescription>
          </div>
          <Badge variant="outline" className="font-mono">
            {isNotScored ? 'Not scored' : String(status)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-foreground">Numeric score</span>
            <span
              className={
                formattedScore === NOT_AVAILABLE_TEXT
                  ? 'italic text-muted-foreground'
                  : 'font-mono font-semibold text-foreground'
              }
            >
              {formattedScore}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {isNotScored
              ? 'This analysis is intentionally marked "Not scored". No single numeric score, star rating, or traffic-light rating is computed so individual nutrient, ingredient, and allergen evidence can be inspected directly.'
              : 'Assessment rule output shown directly from deterministic backend rules.'}
          </p>
        </div>

        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Rule Versions
          </p>
          <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {RULE_LABELS.map(({ key, label }) => (
              <div
                key={key}
                className="rounded-md border border-border bg-card px-3 py-2 text-xs"
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 font-mono font-medium text-foreground">
                  {ruleVersions?.[key] ? `v${ruleVersions[key]}` : NOT_AVAILABLE_TEXT}
                </dd>
              </div>
            ))}
            <div className="rounded-md border border-border bg-card px-3 py-2 text-xs">
              <dt className="text-muted-foreground">Assessment rule</dt>
              <dd className="mt-0.5 font-mono font-medium text-foreground">
                {assessment?.rule_version ? `v${assessment.rule_version}` : NOT_AVAILABLE_TEXT}
              </dd>
            </div>
          </dl>
        </div>
      </CardContent>
    </Card>
  )
}
