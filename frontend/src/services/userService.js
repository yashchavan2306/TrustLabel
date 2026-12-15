import { isAuthAndUserMocked } from '@/config/featureMocks'
import {
  mockAddUserAllergy,
  mockGetScanHistory,
  mockGetUserAllergies,
  mockGetUserPreferences,
  mockGetUserProfile,
  mockRemoveUserAllergy,
  mockUpdateUserPreferences,
  mockUpdateUserProfile,
} from '@/mocks/userFixtures'
import { apiClient } from '@/services/api'

const isUsingMocks = () => isAuthAndUserMocked()

export async function getCurrentUserProfile() {
  if (isUsingMocks()) {
    return mockGetUserProfile()
  }
  const { data } = await apiClient.get('/users/me')
  return data
}

export async function updateCurrentUserProfile(payload) {
  if (isUsingMocks()) {
    return mockUpdateUserProfile(payload)
  }
  const { data } = await apiClient.put('/users/me', payload)
  return data
}

export async function getUserAllergies() {
  if (isUsingMocks()) {
    return mockGetUserAllergies()
  }
  const { data } = await apiClient.get('/users/me/allergies')
  return data
}

export async function addUserAllergy(allergenId) {
  if (isUsingMocks()) {
    return mockAddUserAllergy(allergenId)
  }
  const { data } = await apiClient.post('/users/me/allergies', {
    allergen_id: allergenId,
  })
  return data
}

export async function removeUserAllergy(id) {
  if (isUsingMocks()) {
    return mockRemoveUserAllergy(id)
  }
  await apiClient.delete(`/users/me/allergies/${encodeURIComponent(id)}`)
}

export async function getUserPreferences() {
  if (isUsingMocks()) {
    return mockGetUserPreferences()
  }
  const { data } = await apiClient.get('/users/me/preferences')
  return data
}

export async function updateUserPreferences(preferences) {
  if (isUsingMocks()) {
    return mockUpdateUserPreferences(preferences)
  }
  const { data } = await apiClient.put('/users/me/preferences', {
    preferences,
  })
  return data
}

export async function getScanHistory({ page = 1, pageSize = 5 } = {}) {
  if (isUsingMocks()) {
    return mockGetScanHistory({ page, pageSize })
  }
  const { data } = await apiClient.get('/users/me/history', {
    params: { page, page_size: pageSize },
  })
  return data
}
