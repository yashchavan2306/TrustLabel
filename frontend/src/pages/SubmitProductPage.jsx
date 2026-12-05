import { useEffect, useId, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Clock,
  FilePlus2,
  Loader2,
  ScanText,
  Trash2,
  Upload,
} from 'lucide-react'
import { LimitationsNotice } from '@/components/common/LimitationsNotice'
import { OcrReviewPanel } from '@/components/submissions/OcrReviewPanel'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useCreateSubmission, useMySubmissions } from '@/hooks/useSubmissions'
import {
  runSubmissionOcr,
  uploadSubmissionImage,
} from '@/services/submissionService'
import { validateBarcodeClient } from '@/utils/barcode'
import { NOT_AVAILABLE_TEXT, formatTimestamp } from '@/utils/formatters'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_FILE_BYTES = 5 * 1024 * 1024

const NUTRITION_INPUTS = [
  { key: 'energy_kcal', label: 'Energy', unit: 'kcal' },
  { key: 'carbohydrates_g', label: 'Carbohydrates', unit: 'g' },
  { key: 'sugars_g', label: 'Total Sugars', unit: 'g' },
  { key: 'fat_g', label: 'Total Fat', unit: 'g' },
  { key: 'saturated_fat_g', label: 'Saturated Fat', unit: 'g' },
  { key: 'protein_g', label: 'Protein', unit: 'g' },
  { key: 'fibre_g', label: 'Dietary Fibre', unit: 'g' },
  { key: 'sodium_mg', label: 'Sodium', unit: 'mg' },
  { key: 'salt_g', label: 'Salt', unit: 'g' },
]

function normalizeNumericInputs(basis, values) {
  const result = { basis: basis || null }
  for (const { key } of NUTRITION_INPUTS) {
    const raw = String(values[key] ?? '').trim()
    if (!raw) {
      result[key] = null
    } else {
      const parsed = Number(raw)
      result[key] = Number.isNaN(parsed) ? null : parsed
    }
  }
  return result
}

export function SubmitProductPage() {
  const [searchParams] = useSearchParams()
  const barcodeId = useId()
  const nameId = useId()
  const brandId = useId()
  const ingredientsId = useId()
  const basisId = useId()
  const notesId = useId()
  const imageTypeId = useId()
  const fileInputId = useId()

  const [barcode, setBarcode] = useState(() => searchParams.get('barcode') || '')
  const [productName, setProductName] = useState('')
  const [brand, setBrand] = useState('')
  const [ingredientsText, setIngredientsText] = useState('')
  const [nutritionBasis, setNutritionBasis] = useState('100g')
  const [nutritionValues, setNutritionValues] = useState({})
  const [notes, setNotes] = useState('')

  const [selectedImageType, setSelectedImageType] = useState('ingredients')
  const [attachedImages, setAttachedImages] = useState([])
  const [fileFeedback, setFileFeedback] = useState(null)

  const [ocrResult, setOcrResult] = useState(null)
  const [ocrLoading, setOcrLoading] = useState(false)
  const [formError, setFormError] = useState(null)
  const [submittedRecord, setSubmittedRecord] = useState(null)

  const createSubmissionMutation = useCreateSubmission()
  const { data: mySubmissions } = useMySubmissions(1, 5)

  useEffect(() => {
    return () => {
      for (const img of attachedImages) {
        if (img.previewUrl && img.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(img.previewUrl)
        }
      }
    }
  }, [attachedImages])

  const handleNutritionChange = (key, value) => {
    setNutritionValues((prev) => ({ ...prev, [key]: value }))
  }

  const handleFileChange = (event) => {
    setFileFeedback(null)
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setFileFeedback(
        `Unsupported file type "${file.type || file.name}". Upload a JPEG, PNG, or WebP image.`,
      )
      return
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileFeedback(
        `File "${file.name}" exceeds the 5 MB upload limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`,
      )
      return
    }

    const previewUrl =
      typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : ''

    setAttachedImages((prev) => [
      ...prev,
      {
        id: `local-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        file,
        name: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        imageType: selectedImageType,
        previewUrl,
      },
    ])
  }

  const removeImage = (id) => {
    setAttachedImages((prev) => {
      const target = prev.find((img) => img.id === id)
      if (target?.previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl)
      }
      return prev.filter((img) => img.id !== id)
    })
  }

  const handleRunOcr = async () => {
    if (attachedImages.length === 0) return
    setFormError(null)
    setOcrLoading(true)
    try {
      const primaryImage = attachedImages[0]
      const result = await runSubmissionOcr({
        submissionId: 'draft',
        imageId: primaryImage.id,
        imageName: primaryImage.name,
      })
      setOcrResult(result)

      if (result.parsed_fields?.ingredients_text && !ingredientsText.trim()) {
        setIngredientsText(result.parsed_fields.ingredients_text)
      }
      if (result.parsed_fields?.basis) {
        setNutritionBasis(result.parsed_fields.basis)
      }
      setNutritionValues((prev) => {
        const merged = { ...prev }
        for (const { key } of NUTRITION_INPUTS) {
          if (!merged[key] && result.parsed_fields?.[key]) {
            merged[key] = result.parsed_fields[key]
          }
        }
        return merged
      })
    } catch (err) {
      setFormError(err?.error?.message || 'Unable to run OCR suggestion on this image.')
    } finally {
      setOcrLoading(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError(null)

    const validation = validateBarcodeClient(barcode)
    if (!validation.valid) {
      setFormError(validation.error || 'Enter a valid retail barcode.')
      return
    }
    if (!productName.trim()) {
      setFormError('Product name is required.')
      return
    }

    try {
      const created = await createSubmissionMutation.mutateAsync({
        barcode: validation.barcode,
        product_name: productName.trim(),
        brand: brand.trim() || null,
        ingredients_text: ingredientsText.trim() || null,
        nutrition: normalizeNumericInputs(nutritionBasis, nutritionValues),
        notes: notes.trim() || null,
        ocr_result: ocrResult,
      })

      const uploadedImages = []
      for (const img of attachedImages) {
        const uploaded = await uploadSubmissionImage(created.id, {
          file: img.file,
          imageType: img.imageType,
          previewUrl: img.previewUrl,
        })
        uploadedImages.push(uploaded)
      }

      setSubmittedRecord({
        ...created,
        images: uploadedImages,
      })
    } catch (err) {
      setFormError(err?.error?.message || 'Unable to submit missing product.')
    }
  }

  const primaryOcrImage = attachedImages[0]

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <FilePlus2 className="h-6 w-6 text-primary" aria-hidden="true" />
          Submit Missing Product
        </h1>
        <p className="text-sm text-muted-foreground">
          Provide packaging photos and label details when a barcode is missing. Submissions enter an
          unverified review queue before appearing in catalog results.
        </p>
      </div>

      {submittedRecord ? (
        <Card role="status" className="border-2 border-amber-400 bg-amber-50/50">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Clock className="h-5 w-5 text-amber-700" aria-hidden="true" />
                Submission Received — Pending Review
              </CardTitle>
              <Badge variant="outline" className="border-amber-500 bg-amber-100 text-amber-950">
                Pending review
              </Badge>
            </div>
            <CardDescription className="text-amber-950">
              This submission is currently <strong>unverified</strong> and will not be treated as
              verified product data until an administrator reviews it against packaging photos.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <dl className="grid gap-2 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Submission ID</dt>
                <dd className="font-mono">{submittedRecord.id}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Barcode</dt>
                <dd className="font-mono">{submittedRecord.barcode}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Product name</dt>
                <dd className="font-medium">{submittedRecord.product_name}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Uploaded photos</dt>
                <dd>{submittedRecord.images?.length ?? 0}</dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                className="min-h-[44px]"
                onClick={() => {
                  setSubmittedRecord(null)
                  setOcrResult(null)
                  setProductName('')
                  setBrand('')
                  setIngredientsText('')
                  setNutritionValues({})
                  setNotes('')
                }}
              >
                Submit another product
              </Button>
              <Button asChild className="min-h-[44px]">
                <Link to="/scanner">Back to scanner</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Product Identity & Ingredients</CardTitle>
              <CardDescription>
                Verify the barcode digits and copy ingredients directly from the label.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label htmlFor={barcodeId} className="block text-sm font-medium">
                    Barcode *
                  </label>
                  <input
                    id={barcodeId}
                    type="text"
                    inputMode="numeric"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="8901234567899"
                    className="min-h-[44px] w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm focus-visible:outline-2 focus-visible:outline-ring"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor={nameId} className="block text-sm font-medium">
                    Product name *
                  </label>
                  <input
                    id={nameId}
                    type="text"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="Artisanal Multigrain Bread"
                    className="min-h-[44px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor={brandId} className="block text-sm font-medium">
                    Brand
                  </label>
                  <input
                    id={brandId}
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Baker's Choice"
                    className="min-h-[44px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor={ingredientsId} className="block text-sm font-medium">
                  Ingredients list (exact label text)
                </label>
                <textarea
                  id={ingredientsId}
                  rows={3}
                  value={ingredientsText}
                  onChange={(e) => setIngredientsText(e.target.value)}
                  placeholder="Whole wheat flour, water, yeast, salt..."
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Nutrition Values (Explicit Basis & Units)</CardTitle>
              <CardDescription>
                Leave missing nutrients blank — never fill missing fields with zero.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="max-w-xs space-y-1.5">
                <label htmlFor={basisId} className="block text-sm font-medium">
                  Measurement basis *
                </label>
                <select
                  id={basisId}
                  value={nutritionBasis}
                  onChange={(e) => setNutritionBasis(e.target.value)}
                  className="min-h-[44px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <option value="100g">Per 100 g</option>
                  <option value="100ml">Per 100 ml</option>
                  <option value="serving">Per serving</option>
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {NUTRITION_INPUTS.map(({ key, label, unit }) => (
                  <div key={key} className="space-y-1">
                    <label htmlFor={`sub-${key}`} className="block text-xs font-medium">
                      {label} ({unit})
                    </label>
                    <input
                      id={`sub-${key}`}
                      type="text"
                      inputMode="decimal"
                      value={nutritionValues[key] ?? ''}
                      onChange={(e) => handleNutritionChange(key, e.target.value)}
                      placeholder={`Not set (${unit})`}
                      className="min-h-[44px] w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm focus-visible:outline-2 focus-visible:outline-ring"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Packaging Photos & Optional OCR Check</CardTitle>
              <CardDescription>
                Accepted formats: JPEG, PNG, or WebP up to 5 MB per photo.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1.5">
                  <label htmlFor={imageTypeId} className="block text-xs font-medium">
                    Photo type
                  </label>
                  <select
                    id={imageTypeId}
                    value={selectedImageType}
                    onChange={(e) => setSelectedImageType(e.target.value)}
                    className="min-h-[44px] rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <option value="front">Front packaging</option>
                    <option value="ingredients">Ingredients panel</option>
                    <option value="nutrition">Nutrition table</option>
                    <option value="packaging">Other packaging</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor={fileInputId} className="block text-xs font-medium">
                    Upload packaging photo
                  </label>
                  <input
                    id={fileInputId}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="block min-h-[44px] text-sm file:mr-3 file:rounded-md file:border file:border-input file:bg-muted file:px-3 file:py-2 file:text-xs file:font-medium hover:file:bg-accent"
                  />
                </div>

                {attachedImages.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={ocrLoading}
                    onClick={handleRunOcr}
                    className="min-h-[44px]"
                  >
                    {ocrLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <ScanText className="h-4 w-4" aria-hidden="true" />
                    )}
                    Extract OCR suggestion
                  </Button>
                )}
              </div>

              {fileFeedback && (
                <p role="alert" className="text-sm text-red-700">
                  {fileFeedback}
                </p>
              )}

              {attachedImages.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {attachedImages.map((img) => (
                    <div
                      key={img.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 p-2.5"
                    >
                      <div className="flex items-center gap-3">
                        {img.previewUrl ? (
                          <img
                            src={img.previewUrl}
                            alt={img.name}
                            className="h-14 w-14 rounded border border-border object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded border border-border bg-muted">
                            <Upload className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                          </div>
                        )}
                        <div className="space-y-0.5 text-xs">
                          <p className="font-medium text-foreground">{img.name}</p>
                          <p className="text-muted-foreground">
                            Type: {img.imageType} · {img.sizeKb} KB
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Remove ${img.name}`}
                        onClick={() => removeImage(img.id)}
                        className="min-h-[44px] text-red-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <OcrReviewPanel
                imagePreviewUrl={primaryOcrImage?.previewUrl}
                imageName={primaryOcrImage?.name}
                ocrResult={ocrResult}
                ingredientsText={ingredientsText}
                nutritionBasis={nutritionBasis}
                nutritionValues={nutritionValues}
                onIngredientsChange={setIngredientsText}
                onNutritionChange={handleNutritionChange}
              />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4 pt-6">
              <div className="space-y-1.5">
                <label htmlFor={notesId} className="block text-sm font-medium">
                  Additional notes (optional)
                </label>
                <input
                  id={notesId}
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Purchased location or packaging details"
                  className="min-h-[44px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                />
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={createSubmissionMutation.isPending}
                className="min-h-[44px]"
              >
                {createSubmissionMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                Submit Product for Review
              </Button>
            </CardContent>
          </Card>
        </form>
      )}

      {mySubmissions?.items?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">My Recent Submissions</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border rounded-lg border border-border">
              {mySubmissions.items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-foreground">{item.product_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.brand || NOT_AVAILABLE_TEXT} · Barcode{' '}
                      <span className="font-mono">{item.barcode}</span> ·{' '}
                      {formatTimestamp(item.submitted_at)}
                    </p>
                  </div>
                  <Badge variant="outline">{String(item.status).replace(/_/g, ' ')}</Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <LimitationsNotice />
    </div>
  )
}
