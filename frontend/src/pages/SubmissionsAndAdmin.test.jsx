import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/context/AuthContext'
import {
  MOCK_ADMIN_ACCOUNT,
  MOCK_DEMO_ACCOUNT,
  mockSignIn,
  mockSignOut,
  resetMockAuthForTests,
} from '@/mocks/authFixtures'
import { resetMockSubmissionsStore } from '@/mocks/submissionFixtures'
import { AppRoutes } from '@/routes/AppRoutes'

function renderAppAt(initialPath) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('SubmitProductPage OCR flow and AdminReviewPage', () => {
  const originalCreateObjectUrl = URL.createObjectURL
  const originalRevokeObjectUrl = URL.revokeObjectURL

  beforeEach(() => {
    resetMockAuthForTests()
    resetMockSubmissionsStore()
    vi.stubEnv('VITE_USE_MOCKS', 'true')
    URL.createObjectURL = vi.fn(() => 'blob:mock-preview-url')
    URL.revokeObjectURL = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    URL.createObjectURL = originalCreateObjectUrl
    URL.revokeObjectURL = originalRevokeObjectUrl
  })

  it('prefills barcode from not-found route, validates image uploads, edits OCR suggestions, and submits as pending review', async () => {
    const user = userEvent.setup()
    await mockSignIn({
      email: MOCK_DEMO_ACCOUNT.email,
      password: MOCK_DEMO_ACCOUNT.password,
    })

    const { unmount } = renderAppAt('/product/036000291452')
    const submitLink = await screen.findByRole('link', {
      name: /Submit Missing Product/i,
    })
    expect(submitLink).toHaveAttribute('href', '/submit?barcode=036000291452')
    await user.click(submitLink)

    expect(
      await screen.findByRole('heading', { name: /Submit Missing Product/i }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/Barcode \*/i)).toHaveValue('036000291452')

    const fileInput = screen.getByLabelText(/Upload packaging photo/i)

    const badFile = new File(['hello'], 'notes.pdf', { type: 'application/pdf' })
    fireEvent.change(fileInput, { target: { files: [badFile] } })
    expect(await screen.findByRole('alert')).toHaveTextContent(/Unsupported file type/i)

    const validImage = new File(['fake-jpg-bytes'], 'ingredients.jpg', {
      type: 'image/jpeg',
    })
    fireEvent.change(fileInput, { target: { files: [validImage] } })
    expect(await screen.findByText('ingredients.jpg')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: /Extract OCR suggestion/i }),
    )

    const ocrRegion = await screen.findByRole('region', {
      name: /OCR suggestion review/i,
    })
    expect(ocrRegion).toHaveTextContent(/OCR output is only a suggestion/i)
    expect(screen.getAllByText(/Low confidence/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Verify decimal & unit/i).length).toBeGreaterThanOrEqual(1)

    const ocrSugarsInput = screen.getByLabelText(/Total Sugars \(g\)/i, {
      selector: '#ocr-sugars_g',
    })
    await user.clear(ocrSugarsInput)
    await user.type(ocrSugarsInput, '9.5')

    await user.type(screen.getByLabelText(/Product name \*/i), 'Stoneground Oat Crackers')
    await user.type(screen.getByLabelText(/^Brand$/i), 'North Mill')

    await user.click(
      screen.getByRole('button', { name: /Submit Product for Review/i }),
    )

    expect(
      await screen.findByText(/Submission Received — Pending Review/i),
    ).toBeInTheDocument()
    expect(screen.getByText('Pending review')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/currently unverified/i)
    unmount()

    await mockSignOut()
    await mockSignIn({
      email: MOCK_ADMIN_ACCOUNT.email,
      password: MOCK_ADMIN_ACCOUNT.password,
    })

    renderAppAt('/admin')
    const submittedMatches = await screen.findAllByText('Stoneground Oat Crackers')
    expect(submittedMatches.length).toBeGreaterThanOrEqual(1)
  })

  it('blocks non-admin users from /admin and lets admins review with approve, reject, and correction notes', async () => {
    const user = userEvent.setup()
    await mockSignIn({
      email: MOCK_DEMO_ACCOUNT.email,
      password: MOCK_DEMO_ACCOUNT.password,
    })

    const nonAdminRender = renderAppAt('/admin')
    expect(
      await screen.findByText('Administrator Access Required'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: /Admin Submission Review Queue/i }),
    ).not.toBeInTheDocument()
    nonAdminRender.unmount()

    await mockSignOut()
    await mockSignIn({
      email: MOCK_ADMIN_ACCOUNT.email,
      password: MOCK_ADMIN_ACCOUNT.password,
    })

    renderAppAt('/admin')
    expect(
      await screen.findByRole('heading', {
        name: /Admin Submission Review Queue/i,
      }),
    ).toBeInTheDocument()
    const queueMatches = await screen.findAllByText('Artisanal Multigrain Bread')
    expect(queueMatches.length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/OCR Extracted Text \(Suggestion\)/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Reject$/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Review notes are required/i,
    )

    await user.type(
      screen.getByLabelText(/Review decision notes/i),
      'Verified clear nutrition panel and ingredient photo.',
    )
    await user.click(screen.getByRole('button', { name: /^Approve$/i }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      /marked as "approved"/i,
    )
  })
})
