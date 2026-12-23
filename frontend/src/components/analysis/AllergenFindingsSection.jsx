import { AlertOctagon, AlertTriangle, HelpCircle, Info, ShieldAlert } from 'lucide-react'
import { WhyThisAppeared } from '@/components/analysis/WhyThisAppeared'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NOT_AVAILABLE_TEXT, formatTagLabel } from '@/utils/formatters'

const ALLERGEN_STATE_CONFIG = {
  contains: {
    label: 'Contains',
    Icon: ShieldAlert,
    containerClass: 'border-2 border-red-400 bg-red-50/70',
    iconClass: 'text-red-700',
    badgeVariant: 'destructive',
    badgeClass: '',
    note: 'Explicitly declared or identified in product ingredients.',
  },
  may_contain: {
    label: 'May contain',
    Icon: AlertTriangle,
    containerClass: 'border border-dashed border-amber-500 bg-amber-50/70',
    iconClass: 'text-amber-700',
    badgeVariant: 'outline',
    badgeClass: 'border-amber-500 bg-amber-100 text-amber-950',
    note: 'Precautionary trace statement present on label data.',
  },
  not_declared: {
    label: 'Not declared',
    Icon: Info,
    containerClass: 'border border-slate-300 bg-slate-50/80',
    iconClass: 'text-slate-700',
    badgeVariant: 'secondary',
    badgeClass: 'bg-slate-200 text-slate-900',
    note: 'Absent from available tags and parsed ingredients (not an absence guarantee; verify physical packaging).',
  },
  unknown: {
    label: 'Unknown',
    Icon: HelpCircle,
    containerClass: 'border border-dotted border-violet-400 bg-violet-50/60',
    iconClass: 'text-violet-700',
    badgeVariant: 'outline',
    badgeClass: 'border-violet-400 bg-violet-100 text-violet-950',
    note: 'Source record lacks complete allergen information for verification.',
  },
  conflicting: {
    label: 'Conflicting',
    Icon: AlertOctagon,
    containerClass: 'border-2 border-l-4 border-orange-500 bg-orange-50/80',
    iconClass: 'text-orange-700',
    badgeVariant: 'outline',
    badgeClass: 'border-orange-500 bg-orange-100 text-orange-950 font-semibold',
    note: 'Label tags and ingredient text disagree; manual packaging review required.',
  },
}

export function AllergenFindingsSection({ allergens, ruleVersion }) {
  const findings = allergens?.findings || []

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-primary" aria-hidden="true" />
              Allergen Findings
            </CardTitle>
            <CardDescription>
              Deterministic allergen state per substance. Missing or not-declared records never
              constitute an allergen-free guarantee.
            </CardDescription>
          </div>
          <Badge variant="outline" className="font-mono">
            Rule v{ruleVersion || NOT_AVAILABLE_TEXT}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {findings.length === 0 ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">Allergen information not available</p>
              <p className="mt-0.5 text-xs">
                No allergen findings could be produced from the current record. Do not treat missing
                findings as absence of allergens.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {findings.map((finding, idx) => {
              const config = ALLERGEN_STATE_CONFIG[finding.state] || ALLERGEN_STATE_CONFIG.unknown
              const StateIcon = config.Icon

              return (
                <div
                  key={`${finding.allergen}-${finding.state}-${idx}`}
                  data-allergen-state={finding.state}
                  className={`space-y-3 rounded-lg p-4 ${config.containerClass}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StateIcon
                        className={`h-4 w-4 shrink-0 ${config.iconClass}`}
                        aria-hidden="true"
                      />
                      <h3 className="text-sm font-semibold text-foreground">
                        {formatTagLabel(finding.allergen)}
                      </h3>
                    </div>
                    <Badge variant={config.badgeVariant} className={config.badgeClass}>
                      {config.label}
                    </Badge>
                  </div>

                  <p className="text-xs text-muted-foreground">{config.note}</p>

                  <WhyThisAppeared
                    value={config.label}
                    threshold={NOT_AVAILABLE_TEXT}
                    source="Allergen declarations & parsed ingredients"
                    ruleVersion={ruleVersion}
                    evidence={finding.evidence || []}
                  />
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
