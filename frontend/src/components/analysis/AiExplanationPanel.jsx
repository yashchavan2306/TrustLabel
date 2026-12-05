import { AlertCircle, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { formatMissingFieldPlainLanguage } from '@/utils/formatters'

/**
 * Optional plain-language explanation panel.
 * Renders only when the backend provides a non-empty explanation string, and clearly
 * reminds the reader that it only summarizes rule results and may be imperfect.
 */
export function AiExplanationPanel({ explanation }) {
  const text = explanation?.explanation ? String(explanation.explanation).trim() : ''
  if (!text) {
    return null
  }

  const isAiSource = explanation.source === 'ai'
  const gaps = Array.isArray(explanation.data_gaps_noted)
    ? explanation.data_gaps_noted.filter(Boolean)
    : []

  return (
    <section aria-label="Plain-language explanation">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
                Plain-Language Explanation
              </CardTitle>
              <CardDescription>
                Summary generated from deterministic rule findings.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline">
                {isAiSource ? 'AI explanation' : 'Deterministic summary'}
              </Badge>
              {explanation.cached && <Badge variant="secondary">Cached</Badge>}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            role="note"
            className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50/70 px-3 py-2.5 text-xs text-amber-950"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              This summary explains the deterministic rule results below and{' '}
              <strong>may be imperfect</strong>. Rely on the structured findings and physical
              packaging before making dietary decisions.
            </p>
          </div>

          <p className="text-sm leading-relaxed text-foreground">{text}</p>

          {gaps.length > 0 && (
            <div className="space-y-1 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
              <p className="font-medium text-foreground">Data gaps noted in explanation:</p>
              <p>{gaps.map((gap) => formatMissingFieldPlainLanguage(gap)).join(' · ')}</p>
            </div>
          )}

          {explanation.disclaimer && (
            <p className="text-xs text-muted-foreground">{explanation.disclaimer}</p>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
