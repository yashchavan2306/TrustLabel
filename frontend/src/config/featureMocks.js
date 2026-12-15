/**
 * Per-feature mock switches.
 * Each flag honors an explicit feature override ("true" / "false") and falls back
 * to the global VITE_USE_MOCKS setting so slices can be switched to the live API independently.
 */
function isFeatureMocked(overrideValue) {
  if (overrideValue === 'true') return true
  if (overrideValue === 'false') return false
  return import.meta.env.VITE_USE_MOCKS === 'true'
}

export function isProductLookupMocked() {
  return isFeatureMocked(import.meta.env.VITE_USE_MOCK_PRODUCT)
}

export function isAnalysisMocked() {
  return isFeatureMocked(import.meta.env.VITE_USE_MOCK_ANALYSIS)
}

export function isCompareMocked() {
  return isFeatureMocked(import.meta.env.VITE_USE_MOCK_COMPARE)
}

export function isSearchMocked() {
  return isFeatureMocked(import.meta.env.VITE_USE_MOCK_SEARCH)
}

export function isAlternativesMocked() {
  return isFeatureMocked(import.meta.env.VITE_USE_MOCK_ALTERNATIVES)
}

export function isAuthAndUserMocked() {
  return isFeatureMocked(import.meta.env.VITE_USE_MOCK_AUTH_USER)
}

export function isSubmissionsMocked() {
  return isFeatureMocked(import.meta.env.VITE_USE_MOCK_SUBMISSIONS)
}
