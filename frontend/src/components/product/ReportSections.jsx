import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { Droplet, Info, List, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Chip } from '@/components/ui/chip'
import { Row } from '@/components/ui/row'
import { StatusNotice } from '@/components/ui/status-notice'
import { Tile } from '@/components/ui/tile'
import {
  NOT_AVAILABLE_TEXT,
  formatMissingFieldPlainLanguage,
  formatNullableValue,
  formatNutritionBasis,
  formatTagLabel,
} from '@/utils/formatters'
import {
  PROCESSING_LABELS,
  buildSnapshotTiles,
  mapAllergenState,
  mapDataQualityStatus,
  mapNutritionFindingStatus,
  mapPersonalResult,
} from '@/utils/statusMap'

const NUTRIENT_FIELDS = [
  { key: 'energy_kcal', label: 'Energy', unit: 'kcal' },
  { key: 'fat_g', label: 'Total fat', unit: 'g' },
  { key: 'saturated_fat_g', label: 'Saturated fat', unit: 'g' },
  { key: 'carbohydrates_g', label: 'Carbohydrates', unit: 'g' },
  { key: 'sugars_g', label: 'Sugars', unit: 'g' },
  { key: 'fibre_g', label: 'Dietary fibre', unit: 'g' },
  { key: 'protein_g', label: 'Protein', unit: 'g' },
  { key: 'sodium_mg', label: 'Sodium', unit: 'mg' },
  { key: 'salt_g', label: 'Salt', unit: 'g' },
]

/**
 * Four-tile Label Snapshot strip pulled up over the navy header band.
 */
export function ReportSnapshotTiles({ product, analysis }) {
  const { nutritionValue, allergensValue, ingredientsValue, dataValue } = buildSnapshotTiles(
    product,
    analysis,
  )

  return (
    <section
      aria-label="Label snapshot"
      className="relative z-10 -mt-[28px] grid grid-cols-2 gap-3 tablet:-mt-[56px] tablet:gap-gap-tile desktop:grid-cols-4"
    >
      <Tile variant="amber" icon={Droplet} label="Nutrition" value={nutritionValue} />
      <Tile variant="coral" icon={TriangleAlert} label="Allergens" value={allergensValue} />
      <Tile variant="indigo" icon={List} label="Ingredients" value={ingredientsValue} />
      <Tile variant="teal" icon={Info} label="Data completeness" value={dataValue} />
    </section>
  )
}

/**
 * Nutrition card displaying explicit measurement basis, nutrient rows with never-zero nulls,
 * threshold finding chips, and expandable "Why these appeared" evidence.
 */
export function ReportNutritionCard({ nutrition, analysisNutrition, ruleVersion }) {
  const [whyExpanded, setWhyExpanded] = useState(false)
  const panelId = useId()
  const basisHeading = nutrition?.basis
    ? `Nutrition, ${formatNutritionBasis(nutrition.basis)}`
    : 'Nutrition, Basis not available'

  const findings = analysisNutrition?.findings || []
  const findingsByField = Object.fromEntries(findings.map((f) => [f.field, f]))

  return (
    <Card className="order-1 gap-3 desktop:order-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-section-mobile text-ink tablet:text-section-desktop">
          {basisHeading}
        </h2>
        <span className="text-caption text-muted">
          {nutrition?.basis ? formatNutritionBasis(nutrition.basis) : 'Basis not available'}
        </span>
      </div>

      <div className="flex flex-col">
        {NUTRIENT_FIELDS.map((item, index) => {
          const rawValue = nutrition?.[item.key]
          const formattedValue = formatNullableValue(rawValue, item.unit)
          const finding = findingsByField[item.key]
          const findingMeta = finding ? mapNutritionFindingStatus(finding.status) : null

          return (
            <Row
              key={item.key}
              showDivider={index > 0}
              label={
                <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <span>{item.label}</span>
                  <span className="text-caption text-text-2">{formattedValue}</span>
                </span>
              }
            >
              {findingMeta ? (
                <Chip variant={findingMeta.variant}>{findingMeta.label}</Chip>
              ) : rawValue === null || rawValue === undefined ? (
                <Chip variant="slate">Not available</Chip>
              ) : null}
            </Row>
          )
        })}
      </div>

      {findings.length > 0 && (
        <div className="border-t border-divider pt-2">
          <Button
            type="button"
            variant="link"
            aria-expanded={whyExpanded}
            aria-controls={panelId}
            onClick={() => setWhyExpanded((prev) => !prev)}
            className="h-auto min-h-touch-min px-0"
          >
            {whyExpanded ? 'Hide why these appeared' : 'Why these appeared'}
          </Button>

          {whyExpanded && (
            <div
              id={panelId}
              className="mt-2 space-y-3 rounded-button border border-divider bg-page p-3"
            >
              {findings.map((finding) => {
                const statusMeta = mapNutritionFindingStatus(finding.status)
                const fieldMeta = NUTRIENT_FIELDS.find((n) => n.key === finding.field)
                const label = fieldMeta?.label || formatTagLabel(finding.field)
                const thresholdValue = formatNullableValue(finding.threshold?.value, finding.unit)
                const findingBasis = formatNutritionBasis(finding.basis || nutrition?.basis)

                return (
                  <div
                    key={finding.field}
                    className="space-y-1 border-b border-divider pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-ink">{label}</span>
                      <Chip variant={statusMeta.variant}>{statusMeta.label}</Chip>
                    </div>
                    <p className="text-caption text-text-2">
                      Value: {formatNullableValue(finding.value, finding.unit)} ({findingBasis}) ·
                      Threshold: {thresholdValue}
                    </p>
                    <p className="text-caption text-muted">
                      Source: {finding.threshold?.source || NOT_AVAILABLE_TEXT} · Rule v
                      {finding.threshold?.version || ruleVersion || NOT_AVAILABLE_TEXT}
                    </p>
                    {finding.explanation && (
                      <p className="text-caption text-ink">{finding.explanation}</p>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </Card>
  )
}

/**
 * Allergens card showing explicit "Allergen information not available" when missing
 * and distinct 5-state chips (fill + outline + icon) for declared/analyzed allergens.
 */
export function ReportAllergensCard({ allergens, analysisAllergens }) {
  const [expandedAllergen, setExpandedAllergen] = useState(null)
  const findings = analysisAllergens?.findings || []
  const declared = allergens?.declared || []
  const traces = allergens?.traces || []
  const isUnknownAllergens =
    Boolean(allergens?.unknown) ||
    (findings.length === 0 && declared.length === 0 && traces.length === 0)

  return (
    <Card className="order-2 gap-3 desktop:order-none">
      <h2 className="font-heading text-section-mobile text-ink tablet:text-section-desktop">
        Allergens on the label
      </h2>

      {isUnknownAllergens && (
        <StatusNotice variant="slate">Allergen information not available</StatusNotice>
      )}

      {findings.length > 0 && (
        <div className="flex flex-col">
          {findings.map((finding, index) => {
            const stateMeta = mapAllergenState(finding.state)
            const evidenceList = finding.evidence || []
            const isOpen = expandedAllergen === finding.allergen

            return (
              <div
                key={finding.allergen}
                data-allergen-state={finding.state}
                className={index > 0 ? 'border-t border-divider' : ''}
              >
                <Row
                  showDivider={false}
                  label={formatTagLabel(finding.allergen)}
                  chipLabel={stateMeta.label}
                  chipVariant={stateMeta.variant}
                  chipIcon={stateMeta.icon}
                />
                {evidenceList.length > 0 && (
                  <div className="pb-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedAllergen((prev) =>
                          prev === finding.allergen ? null : finding.allergen,
                        )
                      }
                      aria-expanded={isOpen}
                      className="min-h-touch-min text-caption font-medium text-indigo hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo"
                    >
                      {isOpen ? 'Hide evidence' : 'Why this appeared'}
                    </button>
                    {isOpen && (
                      <ul className="mt-1 list-disc space-y-1 pl-5 text-caption text-text-2">
                        {evidenceList.map((entry) => (
                          <li key={entry}>{entry}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}

/**
 * Separate Personal Compatibility card rendered with dashed indigo border & indigo-wash fill.
 * Keeps "cannot confirm" visually distinct and non-reassuring.
 */
export function ReportPersonalCard({ isAuthenticated, personalization }) {
  const items = personalization?.items || []

  let headline = 'Sign in to check yours'
  let reason = 'Keep your allergies on file for a separate personal check.'

  if (isAuthenticated && personalization) {
    if (items.length === 0) {
      headline = 'No allergies on file'
      reason = 'Add allergies in your profile to run a personal compatibility check.'
    } else if (items.some((i) => i.result === 'match')) {
      headline = 'Match found'
      reason = 'One or more declared allergies match label findings.'
    } else if (items.some((i) => i.result === 'cannot_confirm')) {
      headline = 'Cannot confirm'
      reason =
        'Cannot confirm compatibility because label declarations or trace info are incomplete.'
    } else {
      headline = 'No match found in available data'
      reason = 'No declared allergy appeared in available label data. Always inspect packaging.'
    }
  }

  return (
    <section aria-label="Personal compatibility" className="order-3 desktop:order-none">
      <Card variant="personal" className="gap-3">
        <p className="text-caption font-medium text-muted">Personal compatibility</p>
        <h3 className="font-heading text-section-mobile text-ink tablet:text-section-desktop">
          {headline}
        </h3>
        <p className="text-body text-text-2">{reason}</p>

        {isAuthenticated && items.length > 0 && (
          <div className="flex flex-col border-t border-indigo/20 pt-1">
            {items.map((item, index) => {
              const meta = mapPersonalResult(item.result)
              return (
                <div key={item.allergen} data-personal-result={item.result}>
                  <Row
                    showDivider={index > 0}
                    label={formatTagLabel(item.allergen)}
                    chipLabel={meta.label}
                    chipVariant={meta.variant}
                    chipIcon={meta.icon}
                  />
                </div>
              )
            })}
          </div>
        )}

        <div className="pt-1">
          {isAuthenticated ? (
            <Button variant="secondary" asChild>
              <Link to="/profile">Update my allergies</Link>
            </Button>
          ) : (
            <Button variant="secondary" asChild>
              <Link to="/sign-in">Sign in</Link>
            </Button>
          )}
        </div>
      </Card>
    </section>
  )
}

/**
 * Ingredients card showing raw label text, dashed chips per unmatched term, and processing status.
 */
export function ReportIngredientsCard({ ingredients, analysisIngredients, processing }) {
  const sourceText = ingredients?.source_text
  const unmatchedTerms = analysisIngredients?.unmatched_terms || []
  const normalized = ingredients?.normalized || []
  const processingLabel = PROCESSING_LABELS[processing?.classification] || 'Insufficient evidence'

  return (
    <Card className="order-4 gap-3 desktop:order-none">
      <h2 className="font-heading text-section-mobile text-ink tablet:text-section-desktop">
        Ingredients
      </h2>

      <p className="break-words text-body leading-relaxed text-text-2">
        {sourceText || NOT_AVAILABLE_TEXT}
      </p>

      <div className="space-y-2 border-t border-divider pt-3">
        <p className="text-caption font-medium text-muted">Unmatched terms</p>
        {unmatchedTerms.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {unmatchedTerms.map((term) => (
              <Chip key={term} variant="dashed">
                {term}
              </Chip>
            ))}
          </div>
        ) : (
          <p className="text-caption text-text-2">
            {sourceText ? 'All terms matched.' : NOT_AVAILABLE_TEXT}
          </p>
        )}
      </div>

      <div className="space-y-2 border-t border-divider pt-3">
        <p className="text-caption font-medium text-muted">Parsed terms</p>
        {normalized.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {normalized.map((item, idx) => (
              <Chip
                key={`${item.name}-${idx}`}
                variant={item.match_status === 'unmatched' ? 'dashed' : 'slate'}
              >
                {item.name}
                {item.ins_code ? ` (INS ${item.ins_code})` : ''}
              </Chip>
            ))}
          </div>
        ) : (
          <p className="text-caption text-text-2">{NOT_AVAILABLE_TEXT}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-divider pt-3 text-caption">
        <span className="text-muted">Processing indication</span>
        <Chip variant={processing?.classification === 'insufficient_evidence' ? 'slate' : 'violet'}>
          {processingLabel}
        </Chip>
      </div>
    </Card>
  )
}

/**
 * Data quality panel translating missing contract fields into plain language
 * and showing honest not_scored status without fabricated scores.
 */
export function ReportDataQualityCard({ dataQuality, assessment, ruleVersions }) {
  const qualityMeta = mapDataQualityStatus(dataQuality?.status)
  const missingFields = dataQuality?.missing_fields || []
  const versionEntries = Object.entries(ruleVersions || {})

  return (
    <Card className="order-5 gap-3 desktop:order-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-section-mobile text-ink tablet:text-section-desktop">
          Data quality
        </h2>
        <Chip variant={qualityMeta.variant}>{qualityMeta.label}</Chip>
      </div>

      {missingFields.length > 0 ? (
        <div className="space-y-1.5">
          <p className="text-caption font-medium text-muted">Missing label fields</p>
          <ul className="list-disc space-y-1 pl-5 text-caption text-text-2">
            {missingFields.map((field) => (
              <li key={field}>{formatMissingFieldPlainLanguage(field)}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-caption text-text-2">No missing fields reported for this record.</p>
      )}

      <div className="space-y-1 border-t border-divider pt-3 text-caption text-muted">
        <div className="flex items-center justify-between gap-2">
          <span>Assessment</span>
          <Chip variant="slate">
            {assessment?.status === 'not_scored' ? 'Not scored' : NOT_AVAILABLE_TEXT}
          </Chip>
        </div>
        {versionEntries.length > 0 && (
          <p>Rule versions: {versionEntries.map(([rule, ver]) => `${rule} v${ver}`).join(' · ')}</p>
        )}
      </div>
    </Card>
  )
}
