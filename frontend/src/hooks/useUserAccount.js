import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import {
  addUserAllergy,
  getCurrentUserProfile,
  getScanHistory,
  getUserAllergies,
  getUserPreferences,
  removeUserAllergy,
  updateCurrentUserProfile,
  updateUserPreferences,
} from '@/services/userService'

export function useCurrentUserProfile() {
  const { isAuthenticated } = useAuth()
  return useQuery({
    queryKey: ['user', 'me'],
    queryFn: getCurrentUserProfile,
    enabled: isAuthenticated,
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateCurrentUserProfile,
    onSuccess: (updated) => {
      queryClient.setQueryData(['user', 'me'], updated)
    },
  })
}

export function useUserAllergies() {
  const { isAuthenticated } = useAuth()
  return useQuery({
    queryKey: ['user', 'allergies'],
    queryFn: getUserAllergies,
    enabled: isAuthenticated,
  })
}

export function useAddAllergy() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: addUserAllergy,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'allergies'] })
      queryClient.invalidateQueries({ queryKey: ['product-analysis'] })
    },
  })
}

export function useRemoveAllergy() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: removeUserAllergy,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'allergies'] })
      queryClient.invalidateQueries({ queryKey: ['product-analysis'] })
    },
  })
}

export function useUserPreferences() {
  const { isAuthenticated } = useAuth()
  return useQuery({
    queryKey: ['user', 'preferences'],
    queryFn: getUserPreferences,
    enabled: isAuthenticated,
  })
}

export function useUpdatePreferences() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateUserPreferences,
    onSuccess: (updated) => {
      queryClient.setQueryData(['user', 'preferences'], updated)
      queryClient.invalidateQueries({ queryKey: ['product-analysis'] })
    },
  })
}

export function useScanHistory(page = 1, pageSize = 5) {
  const { isAuthenticated } = useAuth()
  return useQuery({
    queryKey: ['user', 'history', page, pageSize],
    queryFn: () => getScanHistory({ page, pageSize }),
    enabled: isAuthenticated,
  })
}
