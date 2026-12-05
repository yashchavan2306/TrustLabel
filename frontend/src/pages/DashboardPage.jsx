import { Link } from 'react-router-dom'
import {
  ArrowRight,
  History,
  ListChecks,
  ScanBarcode,
  ShieldAlert,
  User,
} from 'lucide-react'
import { LimitationsNotice } from '@/components/common/LimitationsNotice'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import {
  useCurrentUserProfile,
  useScanHistory,
  useUserAllergies,
  useUserPreferences,
} from '@/hooks/useUserAccount'
import { NOT_AVAILABLE_TEXT, formatTimestamp } from '@/utils/formatters'

export function DashboardPage() {
  const { user } = useAuth()
  const { data: profile } = useCurrentUserProfile()
  const { data: allergiesData } = useUserAllergies()
  const { data: preferencesData } = useUserPreferences()
  const { data: historyData } = useScanHistory(1, 3)

  const allergies = allergiesData?.items || []
  const preferences = preferencesData?.items || []
  const recentScans = historyData?.items || []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Personal Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Signed in as{' '}
            <span className="font-medium text-foreground">
              {profile?.display_name || user?.email || NOT_AVAILABLE_TEXT}
            </span>
          </p>
        </div>

        <Button asChild className="min-h-[44px]">
          <Link to="/scanner">
            <ScanBarcode className="h-4 w-4" aria-hidden="true" />
            Scan Barcode
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4 text-primary" aria-hidden="true" />
              Profile & Goal
            </CardTitle>
            <CardDescription>{profile?.email || user?.email || NOT_AVAILABLE_TEXT}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              Dietary goal:{' '}
              <span className="font-medium text-foreground">
                {profile?.dietary_goal
                  ? profile.dietary_goal.replace(/_/g, ' ')
                  : NOT_AVAILABLE_TEXT}
              </span>
            </p>
            <Button asChild variant="outline" size="sm" className="min-h-[44px]">
              <Link to="/profile">
                Manage profile
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="h-4 w-4 text-primary" aria-hidden="true" />
              Declared Allergies ({allergies.length})
            </CardTitle>
            <CardDescription>Used for personal compatibility checks.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {allergies.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {allergies.map((item) => (
                  <Badge key={item.id} variant="outline">
                    {item.canonical_name}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No allergies declared yet.</p>
            )}
            <Button asChild variant="outline" size="sm" className="min-h-[44px]">
              <Link to="/profile">Edit allergies</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ListChecks className="h-4 w-4 text-primary" aria-hidden="true" />
              Dietary Preferences ({preferences.length})
            </CardTitle>
            <CardDescription>Saved patterns and ingredient avoidances.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {preferences.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {preferences.map((item) => (
                  <Badge key={item.id} variant="secondary">
                    {item.preference_value.replace(/_/g, ' ')}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No preferences configured yet.</p>
            )}
            <Button asChild variant="outline" size="sm" className="min-h-[44px]">
              <Link to="/profile">Edit preferences</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <History className="h-5 w-5 text-primary" aria-hidden="true" />
              Recent Scans
            </CardTitle>
            <CardDescription>Latest barcodes checked from your account.</CardDescription>
          </div>
          <Button asChild variant="outline" size="sm" className="min-h-[44px]">
            <Link to="/history">View all history ({historyData?.total ?? 0})</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentScans.length === 0 ? (
            <p className="text-sm text-muted-foreground">No scans recorded yet.</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {recentScans.map((scan) => (
                <li
                  key={scan.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-foreground">
                      {scan.product_name || NOT_AVAILABLE_TEXT}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {scan.brand || NOT_AVAILABLE_TEXT} · {formatTimestamp(scan.scanned_at)}
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm" className="min-h-[44px]">
                    <Link to={`/product/${scan.barcode}/analysis`}>Open analysis</Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <LimitationsNotice />
    </div>
  )
}
