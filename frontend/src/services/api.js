import axios from 'axios'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'

/**
 * Shared Axios instance configured with the backend API base URL.
 * All server communication flows through src/services/ modules.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

/**
 * Normalize any Axios failure into the API contract error envelope:
 * `{ error: { code: string, message: string, details: unknown } }`.
 *
 * @param {unknown} err
 * @returns {{ error: { code: string, message: string, details: unknown }, status: number | null }}
 */
export function normalizeApiError(err) {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status ?? null
    const payload = err.response?.data

    if (
      payload &&
      typeof payload === 'object' &&
      payload.error &&
      typeof payload.error.code === 'string' &&
      typeof payload.error.message === 'string'
    ) {
      return {
        error: {
          code: payload.error.code,
          message: payload.error.message,
          details: payload.error.details ?? null,
        },
        status,
      }
    }

    if (!err.response) {
      return {
        error: {
          code: 'network_error',
          message: 'Unable to reach the backend service.',
          details: null,
        },
        status: null,
      }
    }

    return {
      error: {
        code: 'http_error',
        message: err.message || 'An unexpected API error occurred.',
        details: null,
      },
      status,
    }
  }

  return {
    error: {
      code: 'unknown_error',
      message: err instanceof Error ? err.message : 'An unexpected error occurred.',
      details: null,
    },
    status: null,
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error)),
)
