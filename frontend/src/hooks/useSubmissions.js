import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import {
  createSubmission,
  decideAdminSubmission,
  listAdminSubmissions,
  listMySubmissions,
} from '@/services/submissionService'

export function useMySubmissions(page = 1, pageSize = 10) {
  const { isAuthenticated } = useAuth()
  return useQuery({
    queryKey: ['submissions', 'me', page, pageSize],
    queryFn: () => listMySubmissions({ page, pageSize }),
    enabled: isAuthenticated,
  })
}

export function useCreateSubmission() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createSubmission,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['submissions'] })
    },
  })
}

export function useAdminSubmissions({ status = '', page = 1, pageSize = 20 } = {}) {
  const { isAuthenticated, isAdmin } = useAuth()
  return useQuery({
    queryKey: ['submissions', 'admin', status, page, pageSize],
    queryFn: () => listAdminSubmissions({ status, page, pageSize }),
    enabled: isAuthenticated && isAdmin,
  })
}

export function useAdminSubmissionDecision() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ submissionId, ...payload }) =>
      decideAdminSubmission(submissionId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['submissions'] })
    },
  })
}
