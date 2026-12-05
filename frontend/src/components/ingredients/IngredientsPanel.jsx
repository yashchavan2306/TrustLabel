import { CheckCircle2, HelpCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { NOT_AVAILABLE_TEXT, formatNullableValue } from '@/utils/formatters'

export function IngredientsPanel({ ingredients }) {
  const sourceText = formatNullableValue(ingredients?.source_text)
  const normalized = ingredients?.normalized || []
  const unmatchedCount = normalized.filter((item) => item.match_status === 'unmatched').length

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ingredients</CardTitle>
        <CardDescription>
          Raw label text and parsed ingredient entries (unmatched terms remain visible).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border border-border bg-muted/30 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Label source text
          </p>
          <p
            className={`mt-1 text-sm leading-relaxed ${
              sourceText === NOT_AVAILABLE_TEXT
                ? 'italic text-muted-foreground'
                : 'text-foreground'
            }`}
          >
            {sourceText}
          </p>
        </div>

        {unmatchedCount > 0 && (
          <div className="flex items-start gap-2 rounded-md border border-amber-300/70 bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
            <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              {unmatchedCount} ingredient term{unmatchedCount === 1 ? '' : 's'} could not be
              matched to the reference list and {unmatchedCount === 1 ? 'is' : 'are'} preserved
              below for transparency.
            </span>
          </div>
        )}

        {normalized.length > 0 ? (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {normalized.map((item, idx) => {
              const isMatched = item.match_status === 'reference_match'
              return (
                <li
                  key={`${item.name}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm"
                >
                  <div className="space-y-0.5">
                    <span className="font-medium text-foreground">{item.name}</span>
                    {(item.function || item.ins_code) && (
                      <p className="text-xs text-muted-foreground">
                        {item.function ? `Function: ${item.function}` : ''}
                        {item.function && item.ins_code ? ' · ' : ''}
                        {item.ins_code ? `INS ${item.ins_code}` : ''}
                      </p>
                    )}
                  </div>
                  <Badge variant={isMatched ? 'secondary' : 'outline'} className="gap-1">
                    {isMatched ? (
                      <>
                        <CheckCircle2 className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                        Reference match
                      </>
                    ) : (
                      <>
                        <HelpCircle className="h-3 w-3 text-amber-700" aria-hidden="true" />
                        Unmatched term
                      </>
                    )}
                  </Badge>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-sm italic text-muted-foreground">
            Parsed ingredient entries: {NOT_AVAILABLE_TEXT}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
