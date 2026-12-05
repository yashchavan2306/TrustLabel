import { useId, useState } from 'react'
import { ChevronDown, ChevronUp, Info } from 'lucide-react'
import { NOT_AVAILABLE_TEXT } from '@/utils/formatters'

function displayField(val) {
  if (val === null || val === undefined || val === '') {
    return NOT_AVAILABLE_TEXT
  }
  return String(val)
}

/**
 * Expandable transparency disclosure required on every analysis finding.
 */
export function WhyThisAppeared({
  value,
  threshold,
  source,
  ruleVersion,
  evidence = [],
}) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const evidenceItems = Array.isArray(evidence)
    ? evidence.filter((item) => item !== null && item !== undefined && item !== '')
    : evidence
      ? [String(evidence)]
      : []

  return (
    <div className="rounded-md border border-border/80 bg-muted/30">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          Why this appeared
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div
          id={panelId}
          className="space-y-2 border-t border-border/80 px-3 py-2.5 text-xs text-muted-foreground"
        >
          <dl className="grid gap-1.5 sm:grid-cols-2">
            <div>
              <dt className="font-medium text-foreground">Value</dt>
              <dd>{displayField(value)}</dd>
            </div>
            <div>
              <dt className="font-medium text-foreground">Threshold</dt>
              <dd>{displayField(threshold)}</dd>
            </div>
            <div>
              <dt className="font-medium text-foreground">Source</dt>
              <dd>{displayField(source)}</dd>
            </div>
            <div>
              <dt className="font-medium text-foreground">Rule version</dt>
              <dd className="font-mono">{displayField(ruleVersion)}</dd>
            </div>
          </dl>

          <div>
            <p className="font-medium text-foreground">Evidence</p>
            {evidenceItems.length > 0 ? (
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {evidenceItems.map((entry, idx) => (
                  <li key={`${entry}-${idx}`}>{entry}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-0.5 italic">{NOT_AVAILABLE_TEXT}</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
