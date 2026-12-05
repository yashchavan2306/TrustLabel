import { apiClient } from '@/services/api'

/**
 * Fetch backend and database readiness from GET /api/v1/health.
 *
 * @returns {Promise<{
 *   status: string,
 *   app_env: string,
 *   version: string,
 *   databases: { mongodb: 'ok' | 'unavailable', postgres: 'ok' | 'unavailable' }
 * }>}
 */
export async function fetchHealth() {
  const { data } = await apiClient.get('/health')
  return data
}
