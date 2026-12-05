import { useId, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  Plus,
  ShieldAlert,
  Trash2,
  UserCheck,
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
import {
  useAddAllergy,
  useCurrentUserProfile,
  useRemoveAllergy,
  useUpdatePreferences,
  useUpdateProfile,
  useUserAllergies,
  useUserPreferences,
} from '@/hooks/useUserAccount'
import {
  AVOIDANCE_PREFERENCE_OPTIONS,
  DIET_PREFERENCE_OPTIONS,
  SUPPORTED_ALLERGENS,
} from '@/mocks/userFixtures'
import { NOT_AVAILABLE_TEXT } from '@/utils/formatters'

const DIETARY_GOALS = [
  { value: '', label: 'None specified' },
  { value: 'lower_sugar', label: 'Lower sugar' },
  { value: 'lower_sodium', label: 'Lower sodium' },
  { value: 'higher_protein', label: 'Higher protein' },
  { value: 'higher_fibre', label: 'Higher dietary fibre' },
]

function ProfileDetailsForm({ profile }) {
  const nameId = useId()
  const goalId = useId()
  const [displayName, setDisplayName] = useState(profile?.display_name || '')
  const [dietaryGoal, setDietaryGoal] = useState(profile?.dietary_goal || '')
  const [savedNotice, setSavedNotice] = useState(null)
  const updateProfile = useUpdateProfile()

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSavedNotice(null)
    await updateProfile.mutateAsync({
      display_name: displayName.trim() || null,
      dietary_goal: dietaryGoal || null,
    })
    setSavedNotice('Profile details saved.')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={nameId} className="block text-sm font-medium text-foreground">
            Display name
          </label>
          <input
            id={nameId}
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Alex Smith"
            className="min-h-[44px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor={goalId} className="block text-sm font-medium text-foreground">
            Dietary goal
          </label>
          <select
            id={goalId}
            value={dietaryGoal}
            onChange={(e) => setDietaryGoal(e.target.value)}
            className="min-h-[44px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {DIETARY_GOALS.map((goal) => (
              <option key={goal.value || 'none'} value={goal.value}>
                {goal.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {updateProfile.isError && (
        <p role="alert" className="text-sm text-red-700">
          {updateProfile.error?.error?.message || 'Unable to update profile.'}
        </p>
      )}

      {savedNotice && (
        <p role="status" className="flex items-center gap-1.5 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {savedNotice}
        </p>
      )}

      <Button type="submit" disabled={updateProfile.isPending} className="min-h-[44px]">
        {updateProfile.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        Save profile
      </Button>
    </form>
  )
}

function PreferencesEditor({ initialItems }) {
  const [selected, setSelected] = useState(() =>
    initialItems.map((item) => `${item.preference_type}:${item.preference_value}`),
  )
  const [savedNotice, setSavedNotice] = useState(null)
  const updatePreferences = useUpdatePreferences()

  const togglePreference = (type, value) => {
    const key = `${type}:${value}`
    setSavedNotice(null)
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    )
  }

  const submitPreferences = async (keys, successText) => {
    setSavedNotice(null)
    const payload = keys.map((key) => {
      const [preference_type, preference_value] = key.split(':')
      return { preference_type, preference_value }
    })
    await updatePreferences.mutateAsync(payload)
    setSelected(keys)
    setSavedNotice(successText)
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset className="space-y-2 rounded-lg border border-border p-3">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Dietary preferences
          </legend>
          {DIET_PREFERENCE_OPTIONS.map((option) => {
            const key = `diet:${option.value}`
            return (
              <label key={key} className="flex min-h-[36px] items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={selected.includes(key)}
                  onChange={() => togglePreference('diet', option.value)}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <span>{option.label}</span>
              </label>
            )
          })}
        </fieldset>

        <fieldset className="space-y-2 rounded-lg border border-border p-3">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Ingredients to flag / avoid
          </legend>
          {AVOIDANCE_PREFERENCE_OPTIONS.map((option) => {
            const key = `ingredient_avoidance:${option.value}`
            return (
              <label key={key} className="flex min-h-[36px] items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={selected.includes(key)}
                  onChange={() => togglePreference('ingredient_avoidance', option.value)}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <span>{option.label}</span>
              </label>
            )
          })}
        </fieldset>
      </div>

      {updatePreferences.isError && (
        <p role="alert" className="text-sm text-red-700">
          {updatePreferences.error?.error?.message || 'Unable to update preferences.'}
        </p>
      )}

      {savedNotice && (
        <p role="status" className="flex items-center gap-1.5 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {savedNotice}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={updatePreferences.isPending}
          onClick={() => submitPreferences(selected, 'Dietary preferences updated.')}
          className="min-h-[44px]"
        >
          {updatePreferences.isPending && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          Save preferences
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={updatePreferences.isPending || selected.length === 0}
          onClick={() => submitPreferences([], 'All dietary preferences cleared.')}
          className="min-h-[44px]"
        >
          Clear all preferences
        </Button>
      </div>
    </div>
  )
}

export function ProfilePage() {
  const allergySelectId = useId()
  const { data: profile, isLoading: profileLoading } = useCurrentUserProfile()
  const { data: allergiesData, isLoading: allergiesLoading } = useUserAllergies()
  const { data: preferencesData, isLoading: preferencesLoading } = useUserPreferences()

  const addAllergy = useAddAllergy()
  const removeAllergy = useRemoveAllergy()

  const [selectedAllergen, setSelectedAllergen] = useState('soybeans')
  const [allergyError, setAllergyError] = useState(null)

  const allergies = allergiesData?.items || []
  const preferences = preferencesData?.items || []

  const handleAddAllergy = async (event) => {
    event.preventDefault()
    setAllergyError(null)
    try {
      await addAllergy.mutateAsync(selectedAllergen)
    } catch (err) {
      setAllergyError(err?.error?.message || 'Unable to add declared allergy.')
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Profile, Allergies & Preferences</h1>
        <p className="text-sm text-muted-foreground">
          Manage the dietary profile used to highlight personal compatibility findings when you
          inspect a product analysis.
        </p>
      </div>

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-foreground"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <div className="space-y-1 text-xs leading-relaxed text-muted-foreground">
          <p className="font-semibold text-foreground">
            Why this data is collected & how to remove it
          </p>
          <p>
            Your declared allergies and dietary preferences are stored only to compare product
            label findings against your profile while you are signed in. To remove this data at
            any time, click <strong>Remove</strong> next to any allergy, choose{' '}
            <strong>Clear all preferences</strong>, or set your dietary goal to{' '}
            <strong>None specified</strong>.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserCheck className="h-5 w-5 text-primary" aria-hidden="true" />
            Account & Dietary Goal
          </CardTitle>
          <CardDescription>
            Email: <span className="font-mono">{profile?.email || NOT_AVAILABLE_TEXT}</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          {profileLoading ? (
            <div className="h-24 animate-pulse rounded-lg bg-muted" />
          ) : (
            <ProfileDetailsForm
              key={`${profile?.updated_at || 'init'}`}
              profile={profile}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShieldAlert className="h-5 w-5 text-primary" aria-hidden="true" />
            Declared Allergies ({allergies.length})
          </CardTitle>
          <CardDescription>
            Declared allergies trigger Match, Cannot confirm, or No match found indicators in
            your personal compatibility section.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleAddAllergy} className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor={allergySelectId} className="sr-only">
              Select allergen to add
            </label>
            <select
              id={allergySelectId}
              value={selectedAllergen}
              onChange={(e) => {
                setSelectedAllergen(e.target.value)
                setAllergyError(null)
              }}
              className="min-h-[44px] flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {SUPPORTED_ALLERGENS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} ({item.id})
                </option>
              ))}
            </select>
            <Button type="submit" disabled={addAllergy.isPending} className="min-h-[44px]">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add allergy
            </Button>
          </form>

          {allergyError && (
            <p role="alert" className="flex items-center gap-1.5 text-sm text-red-700">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {allergyError}
            </p>
          )}

          {allergiesLoading ? (
            <div className="h-20 animate-pulse rounded-lg bg-muted" />
          ) : allergies.length === 0 ? (
            <p className="rounded-lg border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
              No allergies declared. Add an allergen above to check products against it.
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {allergies.map((allergy) => (
                <li
                  key={allergy.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{allergy.canonical_name}</Badge>
                    <span className="font-mono text-xs text-muted-foreground">
                      {allergy.allergen_id}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={removeAllergy.isPending}
                    onClick={() => removeAllergy.mutate(allergy.id)}
                    aria-label={`Remove ${allergy.canonical_name}`}
                    className="min-h-[44px] text-red-700 hover:bg-red-50 hover:text-red-900"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Dietary Preferences</CardTitle>
          <CardDescription>
            Choose dietary patterns or ingredient avoidances you track personally.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {preferencesLoading ? (
            <div className="h-24 animate-pulse rounded-lg bg-muted" />
          ) : (
            <PreferencesEditor initialItems={preferences} />
          )}
        </CardContent>
      </Card>

      <LimitationsNotice />
    </div>
  )
}
