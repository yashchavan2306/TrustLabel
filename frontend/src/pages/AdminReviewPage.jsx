import { useId, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  Image as ImageIcon,
  Loader2,
  XCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAdminSubmissionDecision, useAdminSubmissions } from '@/hooks/useSubmissions'
import {
  NOT_AVAILABLE_TEXT,
  formatNullableValue,
  formatNutritionBasis,
  formatTimestamp,
} from '@/utils/formatters'

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'pending_review', label: 'Pending review' },
  { value: 'correction_requested', label: 'Correction requested' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

export function AdminReviewPage() {
  const notesId = useId()
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [reviewNotes, setReviewNotes] = useState('')
  const [actionError, setActionError] = useState(null)
  const [actionSuccess, setActionSuccess] = useState(null)

  const { data, isLoading, isError, error } = useAdminSubmissions({
    status: statusFilter,
    page: 1,
    pageSize: 20,
  })
  const decideMutation = useAdminSubmissionDecision()

  const items = data?.items || []
  const activeSubmission = items.find((item) => item.id === selectedId) || items[0] || null

  const handleDecision = async (decision) => {
    if (!activeSubmission) return
    setActionError(null)
    setActionSuccess(null)

    try {
      const res = await decideMutation.mutateAsync({
        submissionId: activeSubmission.id,
        decision,
        notes: reviewNotes.trim() || null,
      })
      setActionSuccess(`Submission ${res.id} marked as "${String(res.status).replace(/_/g, ' ')}".`)
      setReviewNotes('')
    } catch (err) {
      setActionError(err?.error?.message || 'Unable to save review decision.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ClipboardCheck className="h-6 w-6 text-primary" aria-hidden="true" />
          Admin Submission Review Queue
        </h1>
        <p className="text-sm text-muted-foreground">
          Compare uploaded packaging evidence and OCR suggestions beside submitted product fields
          before approving, requesting corrections, or rejecting.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((filter) => (
          <Button
            key={filter.value || 'all'}
            type="button"
            variant={statusFilter === filter.value ? 'default' : 'outline'}
            size="sm"
            className="min-h-[44px]"
            onClick={() => {
              setStatusFilter(filter.value)
              setSelectedId(null)
            }}
          >
            {filter.label}
          </Button>
        ))}
      </div>

      {isLoading && (
        <div className="h-56 animate-pulse rounded-xl bg-muted" aria-label="Loading admin queue" />
      )}

      {!isLoading && isError && (
        <Card role="alert" className="border-red-300">
          <CardHeader>
            <CardTitle className="text-red-900">Unable to load admin queue</CardTitle>
            <CardDescription>{error?.error?.message || 'Access denied or error.'}</CardDescription>
          </CardHeader>
        </Card>
      )}

      {!isLoading && !isError && items.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No submissions found for this filter.
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && items.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-base">Queue ({items.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {items.map((item) => {
                const isSelected = activeSubmission?.id === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id)
                      setActionError(null)
                      setActionSuccess(null)
                    }}
                    className={`w-full rounded-lg border p-3 text-left text-sm transition-colors ${
                      isSelected
                        ? 'border-primary bg-primary/5'
                        : 'border-border bg-card hover:bg-muted/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-foreground">{item.product_name}</span>
                      <Badge variant="outline" className="text-[11px]">
                        {String(item.status).replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">{item.barcode}</p>
                    <p className="text-xs text-muted-foreground">
                      Submitted {formatTimestamp(item.submitted_at)}
                    </p>
                  </button>
                )
              })}
            </CardContent>
          </Card>

          {activeSubmission && (
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>{activeSubmission.product_name}</CardTitle>
                    <CardDescription>
                      Barcode <span className="font-mono">{activeSubmission.barcode}</span> · Brand:{' '}
                      {formatNullableValue(activeSubmission.brand)}
                    </CardDescription>
                  </div>
                  <Badge variant="secondary">
                    {String(activeSubmission.status).replace(/_/g, ' ')}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="min-w-0 space-y-3 rounded-lg border border-border bg-muted/20 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Evidence (Images & OCR)
                    </p>

                    {activeSubmission.images?.length > 0 ? (
                      <ul className="space-y-2">
                        {activeSubmission.images.map((img) => (
                          <li
                            key={img.id}
                            className="space-y-1.5 rounded border border-border bg-background p-2 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 font-medium">
                                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                {img.image_type}
                              </span>
                              <span className="truncate font-mono text-[11px] text-muted-foreground">
                                {img.storage_path}
                              </span>
                            </div>
                            {img.preview_url && (
                              <img
                                src={img.preview_url}
                                alt={`${img.image_type} evidence`}
                                className="max-h-40 w-full rounded object-contain"
                              />
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs italic text-muted-foreground">
                        Packaging images: {NOT_AVAILABLE_TEXT}
                      </p>
                    )}

                    <div className="rounded border border-border bg-background p-2.5 text-xs">
                      <p className="font-semibold text-foreground">
                        OCR Extracted Text (Suggestion)
                      </p>
                      <p className="mt-1 text-muted-foreground">
                        {activeSubmission.ocr_result?.extracted_text || NOT_AVAILABLE_TEXT}
                      </p>
                    </div>
                  </div>

                  <div className="min-w-0 space-y-3 rounded-lg border border-border bg-muted/20 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Submitted Product Fields
                    </p>
                    <dl className="space-y-2 text-xs">
                      <div>
                        <dt className="font-medium text-foreground">Ingredients</dt>
                        <dd className="text-muted-foreground">
                          {formatNullableValue(activeSubmission.ingredients_text)}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-medium text-foreground">Nutrition basis</dt>
                        <dd className="text-muted-foreground">
                          {activeSubmission.nutrition?.basis
                            ? formatNutritionBasis(activeSubmission.nutrition.basis)
                            : NOT_AVAILABLE_TEXT}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-medium text-foreground">Key nutrients</dt>
                        <dd className="font-mono text-muted-foreground">
                          {activeSubmission.nutrition
                            ? `Energy ${formatNullableValue(activeSubmission.nutrition.energy_kcal, 'kcal')} · Sugars ${formatNullableValue(activeSubmission.nutrition.sugars_g, 'g')} · Salt ${formatNullableValue(activeSubmission.nutrition.salt_g, 'g')}`
                            : NOT_AVAILABLE_TEXT}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-medium text-foreground">Submitter notes</dt>
                        <dd className="text-muted-foreground">
                          {formatNullableValue(activeSubmission.notes)}
                        </dd>
                      </div>
                      {activeSubmission.review_notes && (
                        <div>
                          <dt className="font-medium text-foreground">Prior review notes</dt>
                          <dd className="text-muted-foreground">{activeSubmission.review_notes}</dd>
                        </div>
                      )}
                    </dl>
                  </div>
                </div>

                {actionError && (
                  <p role="alert" className="flex items-center gap-1.5 text-sm text-red-700">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {actionError}
                  </p>
                )}

                {actionSuccess && (
                  <p role="status" className="flex items-center gap-1.5 text-sm text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {actionSuccess}
                  </p>
                )}

                <div className="space-y-3 border-t border-border pt-4">
                  <div className="space-y-1.5">
                    <label htmlFor={notesId} className="block text-sm font-medium">
                      Review decision notes (required for rejection or correction request)
                    </label>
                    <textarea
                      id={notesId}
                      rows={2}
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      placeholder="Document evidence comparison or required fixes..."
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      disabled={decideMutation.isPending}
                      onClick={() => handleDecision('approved')}
                      className="min-h-[44px]"
                    >
                      {decideMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      )}
                      Approve
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={decideMutation.isPending}
                      onClick={() => handleDecision('correction_requested')}
                      className="min-h-[44px]"
                    >
                      <FileWarning className="h-4 w-4" aria-hidden="true" />
                      Request correction
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={decideMutation.isPending}
                      onClick={() => handleDecision('rejected')}
                      className="min-h-[44px]"
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      Reject
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
