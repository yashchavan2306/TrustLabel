import { Link, useLocation } from 'react-router-dom'
import { AlertTriangle, Info, LogIn, ShieldAlert, UserCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import { formatTagLabel } from '@/utils/formatters'

const RESULT_CONFIG = {
  match: {
    label: 'Match',
    Icon: ShieldAlert,
    cardClass: 'border-2 border-red-500 bg-red-50/80',
    iconClass: 'text-red-700',
    badgeVariant: 'destructive',
    badgeClass: '',
    summary: 'Matches an allergen declared in your personal profile.',
  },
  cannot_confirm: {
    label: 'Cannot confirm',
    Icon: AlertTriangle,
    cardClass: 'border-2 border-dashed border-amber-500 bg-amber-50',
    iconClass: 'text-amber-800',
    badgeVariant: 'outline',
    badgeClass: 'border-amber-600 bg-amber-200 text-amber-950 font-semibold',
    summary:
      'Product label data is incomplete, precautionary, or conflicting — cannot confirm compatibility. Verify physical packaging.',
  },
  no_match_found: {
    label: 'No match found',
    Icon: Info,
    cardClass: 'border border-slate-300 bg-slate-50',
    iconClass: 'text-slate-700',
    badgeVariant: 'secondary',
    badgeClass: 'bg-slate-200 text-slate-900',
    summary:
      'No evidence found in available label data (never guarantees absence; verify physical packaging).',
  },
}

/**
 * Visually distinct section showing personal compatibility separate from general label analysis.
 * Unauthenticated users receive only a sign-in prompt and never see personal results.
 */
export function PersonalCompatibilitySection({ personalization }) {
  const { isAuthenticated, user } = useAuth()
  const location = useLocation()
  const items = personalization?.items || []

  return (
    <section
      aria-label="Personal compatibility"
      className="rounded-xl border-2 border-primary/25 bg-primary/[0.03] p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-foreground">Personal Compatibility</h2>
        </div>
        <Badge variant="outline">Separate from general analysis</Badge>
      </div>

      {!isAuthenticated ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base">Sign in for personal compatibility</CardTitle>
            <CardDescription>
              The general label analysis above does not reflect your personal allergies or dietary
              profile. Sign in to check declared allergies against this product.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button asChild className="min-h-[44px]">
              <Link to="/sign-in" state={{ from: location }}>
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign in to view personal compatibility
              </Link>
            </Button>
            <Button asChild variant="outline" className="min-h-[44px]">
              <Link to="/signup">Create account</Link>
            </Button>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">No declared allergies in your profile</CardTitle>
            <CardDescription>
              Signed in as {user?.email}. Add allergies in your profile to compare them against this
              product&apos;s allergen findings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="min-h-[44px]">
              <Link to="/profile">Configure profile allergies</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const config = RESULT_CONFIG[item.result] || RESULT_CONFIG.cannot_confirm
            const ResultIcon = config.Icon

            return (
              <div
                key={`${item.allergen}-${item.result}-${idx}`}
                data-personal-result={item.result}
                className={`space-y-2 rounded-lg p-4 ${config.cardClass}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ResultIcon
                      className={`h-4 w-4 shrink-0 ${config.iconClass}`}
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-foreground">
                      {formatTagLabel(item.allergen)}
                    </span>
                  </div>
                  <Badge variant={config.badgeVariant} className={config.badgeClass}>
                    {config.label}
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground">{config.summary}</p>

                {Array.isArray(item.evidence) && item.evidence.length > 0 && (
                  <ul className="list-disc space-y-0.5 pl-5 text-xs text-foreground/90">
                    {item.evidence.map((entry, entryIdx) => (
                      <li key={`${entry}-${entryIdx}`}>{entry}</li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
