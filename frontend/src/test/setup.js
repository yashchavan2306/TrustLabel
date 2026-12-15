import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

beforeEach(() => {
  vi.stubEnv('VITE_USE_MOCKS', 'true')
  vi.stubEnv('VITE_USE_MOCK_PRODUCT', 'true')
  vi.stubEnv('VITE_USE_MOCK_ANALYSIS', 'true')
  vi.stubEnv('VITE_USE_MOCK_COMPARE', 'true')
  vi.stubEnv('VITE_USE_MOCK_SEARCH', 'true')
  vi.stubEnv('VITE_USE_MOCK_ALTERNATIVES', 'true')
  vi.stubEnv('VITE_USE_MOCK_AUTH_USER', 'true')
  vi.stubEnv('VITE_USE_MOCK_SUBMISSIONS', 'true')
})

afterEach(() => {
  vi.unstubAllEnvs()
  cleanup()
})
