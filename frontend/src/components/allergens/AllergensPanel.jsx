import { AlertTriangle, HelpCircle, Info, ShieldAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { formatTagLabel } from '@/utils/formatters'

export function AllergensPanel({ allergens }) {
  const declared = allergens?.declared || []
  const traces = allergens?.traces || []
  const isUnknown = allergens?.unknown !== false

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-primary" aria-hidden="true" />
          Declared Allergens
        </CardTitle>
        <CardDescription>
          Label allergen declarations and precautionary trace statements. Missing data never
          indicates absence.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isUnknown && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">Allergen information not available</p>
              <p className="mt-0.5 text-xs leading-relaxed">
                Complete allergen declarations were not supplied in this record. Do not treat
                missing declarations as absence of allergens.
              </p>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Declared allergens (contains)
          </p>
          {declared.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {declared.map((tag) => (
                <Badge key={tag} variant="destructive" className="gap-1">
                  <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                  Contains: {formatTagLabel(tag)}
                </Badge>
              ))}
            </div>
          ) : isUnknown ? (
            <p className="text-sm italic text-muted-foreground">
              Allergen information not available
            </p>
          ) : (
            <div className="flex items-start gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                No allergens declared in the available label data (not a safety guarantee; verify
                physical packaging).
              </span>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Precautionary statements (may contain / traces)
          </p>
          {traces.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {traces.map((tag) => (
                <Badge
                  key={tag}
                  variant="outline"
                  className="gap-1 border-amber-400 bg-amber-50 text-amber-950"
                >
                  <AlertTriangle className="h-3 w-3 text-amber-700" aria-hidden="true" />
                  May contain: {formatTagLabel(tag)}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-sm italic text-muted-foreground">
              {isUnknown
                ? 'Trace information not available'
                : 'No precautionary traces declared in available data'}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
