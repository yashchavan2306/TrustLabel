import { AlertTriangle, FileText } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatNutritionBasis } from '@/utils/formatters'

const DECIMAL_UNIT_PRONE_FIELDS = new Set(['sugars_g', 'saturated_fat_g', 'salt_g', 'sodium_mg'])

const EDITABLE_NUTRITION_FIELDS = [
  { key: 'energy_kcal', label: 'Energy', unit: 'kcal' },
  { key: 'sugars_g', label: 'Total Sugars', unit: 'g' },
  { key: 'saturated_fat_g', label: 'Saturated Fat', unit: 'g' },
  { key: 'salt_g', label: 'Salt', unit: 'g' },
  { key: 'sodium_mg', label: 'Sodium', unit: 'mg' },
]

/**
 * Side-by-side OCR suggestion review panel.
 * Highlights low-confidence and decimal/unit-prone fields for human editing prior to submit.
 */
export function OcrReviewPanel({
  imagePreviewUrl,
  imageName,
  ocrResult,
  ingredientsText,
  nutritionBasis,
  nutritionValues,
  onIngredientsChange,
  onNutritionChange,
}) {
  if (!ocrResult) return null

  const fieldConfidences = ocrResult.field_confidences || {}
  const ingredientsLowConfidence = (fieldConfidences.ingredients_text ?? 1) < 0.8

  return (
    <section
      aria-label="OCR suggestion review"
      className="space-y-4 rounded-xl border-2 border-amber-400 bg-amber-50/40 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300/70 pb-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p className="text-sm font-semibold text-amber-950">
            OCR Correction Step — Suggestions Only
          </p>
        </div>
        <Badge variant="outline" className="border-amber-500 bg-amber-100 text-amber-950">
          Suggestion only (Overall confidence {Math.round((ocrResult.confidence ?? 0) * 100)}%)
        </Badge>
      </div>

      <p className="text-xs leading-relaxed text-amber-950">
        OCR output is only a suggestion and is never stored as verified data without review. Compare
        each highlighted field beside the packaging photo and fix decimals, units, or spelling
        before submitting.
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Uploaded image & raw OCR text
          </p>
          {imagePreviewUrl ? (
            <img
              src={imagePreviewUrl}
              alt={imageName || 'Uploaded packaging label'}
              className="max-h-64 w-full rounded-lg border border-border bg-background object-contain"
            />
          ) : (
            <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 text-xs text-muted-foreground">
              Preview unavailable for {imageName || 'uploaded file'}
            </div>
          )}

          <div className="rounded-lg border border-border bg-background p-3 text-xs">
            <p className="mb-1 flex items-center gap-1.5 font-medium text-foreground">
              <FileText className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              Raw extracted OCR text
            </p>
            <p className="leading-relaxed text-muted-foreground">{ocrResult.extracted_text}</p>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Editable fields ({formatNutritionBasis(nutritionBasis)})
          </p>

          <div
            className={`space-y-1.5 rounded-lg border p-3 ${
              ingredientsLowConfidence
                ? 'border-amber-500 bg-amber-50'
                : 'border-border bg-background'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="ocr-ingredients-edit"
                className="text-xs font-semibold text-foreground"
              >
                Ingredients text
              </label>
              {ingredientsLowConfidence && (
                <Badge
                  variant="outline"
                  className="border-amber-500 bg-amber-100 text-[11px] text-amber-950"
                >
                  Low confidence ({Math.round((fieldConfidences.ingredients_text ?? 0) * 100)}%)
                </Badge>
              )}
            </div>
            <textarea
              id="ocr-ingredients-edit"
              rows={3}
              value={ingredientsText}
              onChange={(e) => onIngredientsChange(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-2.5 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {EDITABLE_NUTRITION_FIELDS.map(({ key, label, unit }) => {
              const conf = fieldConfidences[key]
              const isLowConf = conf !== undefined && conf < 0.8
              const isDecimalProne = DECIMAL_UNIT_PRONE_FIELDS.has(key)

              return (
                <div
                  key={key}
                  className={`space-y-1.5 rounded-lg border p-2.5 ${
                    isLowConf || isDecimalProne
                      ? 'border-amber-400 bg-amber-50/70'
                      : 'border-border bg-background'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <label htmlFor={`ocr-${key}`} className="text-xs font-medium text-foreground">
                      {label} ({unit})
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {isLowConf && (
                        <Badge
                          variant="outline"
                          className="border-amber-500 bg-amber-100 text-[10px] text-amber-950"
                        >
                          Low confidence
                        </Badge>
                      )}
                      {isDecimalProne && (
                        <Badge
                          variant="outline"
                          className="border-orange-400 bg-orange-50 text-[10px] text-orange-950"
                        >
                          Verify decimal & unit
                        </Badge>
                      )}
                    </div>
                  </div>
                  <input
                    id={`ocr-${key}`}
                    type="text"
                    inputMode="decimal"
                    value={nutritionValues[key] ?? ''}
                    onChange={(e) => onNutritionChange(key, e.target.value)}
                    placeholder={`e.g. 0.0 (${unit})`}
                    className="min-h-[40px] w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm font-mono text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  />
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
