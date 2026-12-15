import { Factory } from 'lucide-react'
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

const CLASSIFICATION_LABELS = {
  unprocessed: 'Unprocessed / minimally processed indicators',
  minimally_processed: 'Minimally processed indicators',
  processed_culinary_ingredients: 'Processed culinary ingredients',
  processed: 'Processed',
  ultra_processed: 'Ultra-processed indicators',
  insufficient_evidence: 'Insufficient evidence',
}

export function ProcessingClassificationCard({ processing, ruleVersion }) {
  const rawClassification = processing?.classification
  const classificationLabel =
    CLASSIFICATION_LABELS[rawClassification] ||
    (rawClassification ? String(rawClassification).replace(/_/g, ' ') : 'Insufficient evidence')
  const evidence = processing?.evidence || []
  const isInsufficient = !rawClassification || rawClassification === 'insufficient_evidence'

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Factory className="h-5 w-5 text-primary" aria-hidden="true" />
              Processing Classification
            </CardTitle>
            <CardDescription>
              Formulation indicators derived strictly from reported ingredients and additives.
            </CardDescription>
          </div>
          <Badge variant="outline" className="font-mono">
            Rule v{ruleVersion || NOT_AVAILABLE_TEXT}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-4 py-3">
          <span className="text-sm font-medium text-foreground">Classification</span>
          <Badge variant={isInsufficient ? 'outline' : 'secondary'}>
            {classificationLabel}
          </Badge>
        </div>

        {evidence.length > 0 ? (
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {evidence.map((item, idx) => (
              <li key={`${item}-${idx}`}>{item}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm italic text-muted-foreground">
            Processing evidence: {NOT_AVAILABLE_TEXT}
          </p>
        )}

        <WhyThisAppeared
          value={classificationLabel}
          threshold={NOT_AVAILABLE_TEXT}
          source="Ingredient & additive rule evaluation"
          ruleVersion={ruleVersion}
          evidence={evidence}
        />
      </CardContent>
    </Card>
  )
}
