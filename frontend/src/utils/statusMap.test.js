import { describe, expect, it } from 'vitest'
import {
  buildSnapshotTiles,
  formatSourceName,
  formatUpdatedAgo,
  mapAllergenState,
  mapDataQualityStatus,
  mapNutritionFindingStatus,
  mapPersonalResult,
} from '@/utils/statusMap'

describe('statusMap (DESIGN.md section 8)', () => {
  it('maps every nutrition finding status plus null safely to Not available', () => {
    expect(mapNutritionFindingStatus('above_threshold')).toEqual({
      variant: 'amber',
      label: 'Above threshold',
    })
    expect(mapNutritionFindingStatus('within_threshold')).toEqual({
      variant: 'teal',
      label: 'Within threshold',
    })
    expect(mapNutritionFindingStatus('not_available')).toEqual({
      variant: 'slate',
      label: 'Not available',
    })
    expect(mapNutritionFindingStatus(null)).toEqual({
      variant: 'slate',
      label: 'Not available',
    })
    expect(mapNutritionFindingStatus(undefined)).toEqual({
      variant: 'slate',
      label: 'Not available',
    })
  })

  it('maps all five allergen states with distinct variants and icons plus null fallback', () => {
    const contains = mapAllergenState('contains')
    const mayContain = mapAllergenState('may_contain')
    const notDeclared = mapAllergenState('not_declared')
    const unknown = mapAllergenState('unknown')
    const conflicting = mapAllergenState('conflicting')
    const nullFallback = mapAllergenState(null)

    expect(contains).toMatchObject({ variant: 'coral', label: 'Contains' })
    expect(mayContain).toMatchObject({ variant: 'amber', label: 'May contain' })
    expect(notDeclared).toMatchObject({ variant: 'slate', label: 'Not declared' })
    expect(unknown).toMatchObject({ variant: 'dashed', label: 'Unknown' })
    expect(conflicting).toMatchObject({ variant: 'violet', label: 'Conflicting' })
    expect(nullFallback).toMatchObject({ variant: 'dashed', label: 'Unknown' })

    const icons = new Set([
      contains.icon,
      mayContain.icon,
      notDeclared.icon,
      unknown.icon,
      conflicting.icon,
    ])
    expect(icons.size).toBe(5)
  })

  it('maps personal compatibility results and handles null conservatively as Cannot confirm', () => {
    expect(mapPersonalResult('match')).toMatchObject({ variant: 'coral', label: 'Match' })
    expect(mapPersonalResult('cannot_confirm')).toMatchObject({
      variant: 'dashed',
      label: 'Cannot confirm',
    })
    expect(mapPersonalResult('no_match_found')).toMatchObject({
      variant: 'slate',
      label: 'No match found in available data',
    })
    expect(mapPersonalResult(null)).toMatchObject({
      variant: 'dashed',
      label: 'Cannot confirm',
    })
  })

  it('maps data quality statuses plus null fallback cleanly', () => {
    expect(mapDataQualityStatus('complete')).toEqual({ variant: 'teal', label: 'Complete' })
    expect(mapDataQualityStatus('partial')).toEqual({ variant: 'amber', label: 'Partial data' })
    expect(mapDataQualityStatus('poor')).toEqual({ variant: 'slate', label: 'Limited data' })
    expect(mapDataQualityStatus(null)).toEqual({ variant: 'slate', label: 'Limited data' })
  })

  it('formats source names, updated days ago, and builds snapshot tiles accurately including null data', () => {
    expect(formatSourceName('open_food_facts')).toBe('Open Food Facts')
    expect(formatSourceName(null)).toBe('Not available')

    const now = Date.parse('2026-12-23T12:00:00Z')
    expect(formatUpdatedAgo('2026-12-23T08:00:00Z', now)).toBe('Updated today')
    expect(formatUpdatedAgo('2026-12-22T08:00:00Z', now)).toBe('Updated 1 day ago')
    expect(formatUpdatedAgo('2026-12-18T08:00:00Z', now)).toBe('Updated 5 days ago')
    expect(formatUpdatedAgo(null, now)).toBe('Updated date not available')

    expect(buildSnapshotTiles(null, null)).toEqual({
      nutritionValue: 'Not available',
      allergensValue: 'Allergens unknown',
      ingredientsValue: 'Not available',
      dataValue: 'Partial, 0 missing',
    })
  })
})
