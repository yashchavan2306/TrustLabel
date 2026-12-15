import { isSubmissionsMocked } from '@/config/featureMocks'
import {
  mockCreateSubmission,
  mockDecideAdminSubmission,
  mockListAdminSubmissions,
  mockListMySubmissions,
  mockRunSubmissionOcr,
  mockUploadSubmissionImage,
} from '@/mocks/submissionFixtures'
import { apiClient } from '@/services/api'

const isUsingMocks = () => isSubmissionsMocked()

export async function createSubmission(payload) {
  if (isUsingMocks()) {
    return mockCreateSubmission(payload)
  }
  const { data } = await apiClient.post('/submissions', {
    barcode: payload.barcode,
    product_name: payload.product_name,
    brand: payload.brand || null,
    notes: payload.notes || null,
  })
  return data
}

export async function uploadSubmissionImage(submissionId, { file, imageType, previewUrl }) {
  if (isUsingMocks()) {
    return mockUploadSubmissionImage(submissionId, { file, imageType, previewUrl })
  }
  const formData = new FormData()
  formData.append('file', file)
  formData.append('image_type', imageType || 'front')
  const { data } = await apiClient.post(
    `/submissions/${encodeURIComponent(submissionId)}/images`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )
  return data
}

export async function runSubmissionOcr({ submissionId, imageId, imageName }) {
  if (isUsingMocks()) {
    return mockRunSubmissionOcr({ submissionId, imageName })
  }
  const { data } = await apiClient.post(
    `/submissions/${encodeURIComponent(submissionId)}/ocr`,
    { image_id: imageId },
  )
  return data
}

export async function listMySubmissions({ page = 1, pageSize = 10 } = {}) {
  if (isUsingMocks()) {
    return mockListMySubmissions({ page, pageSize })
  }
  const { data } = await apiClient.get('/submissions/me', {
    params: { page, page_size: pageSize },
  })
  return data
}

export async function listAdminSubmissions({ status = '', page = 1, pageSize = 20 } = {}) {
  if (isUsingMocks()) {
    return mockListAdminSubmissions({ status, page, pageSize })
  }
  const { data } = await apiClient.get('/admin/submissions', {
    params: { status: status || undefined, page, page_size: pageSize },
  })
  return data
}

export async function decideAdminSubmission(submissionId, payload) {
  if (isUsingMocks()) {
    return mockDecideAdminSubmission(submissionId, payload)
  }
  const { data } = await apiClient.post(
    `/admin/submissions/${encodeURIComponent(submissionId)}/decision`,
    {
      decision: payload.decision,
      notes: payload.notes || null,
      normalized_product_data: payload.normalizedProductData || null,
    },
  )
  return data
}
