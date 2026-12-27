import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { ScrollToTop } from '@/components/layout/ScrollToTop'
import { SiteLayout } from '@/components/layout/SiteLayout'
import { AdminReviewPage } from '@/pages/AdminReviewPage'
import { AlternativesPage } from '@/pages/AlternativesPage'
import { ComparePage } from '@/pages/ComparePage'
import { DashboardPage } from '@/pages/DashboardPage'
import { HistoryPage } from '@/pages/HistoryPage'
import { HomePage } from '@/pages/HomePage'
import { LandingPage } from '@/pages/LandingPage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ProductDetailsPage } from '@/pages/ProductDetailsPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { ScannerPage } from '@/pages/ScannerPage'
import { SearchPage } from '@/pages/SearchPage'
import { SignupPage } from '@/pages/SignupPage'
import {
  BlogPostPage,
  BlogsPage,
  ContactPage,
  DataSourcesPage,
  FaqsPage,
  FeedbackPage,
  PrivacyPage,
  RatingPage,
  TermsPage,
} from '@/pages/SitePages'
import { SubmitProductPage } from '@/pages/SubmitProductPage'
import { TokenSheet } from '@/pages/TokenSheet'
import { ProtectedRoute } from '@/routes/ProtectedRoute'

/**
 * Redirect legacy `/product/:barcode/analysis` URLs to the unified `/product/:barcode` report route.
 */
function ProductAnalysisRedirect() {
  const { barcode } = useParams()
  return <Navigate to={`/product/${barcode}`} replace />
}

/**
 * Two-layout application router separating public SiteLayout pages from AppLayout tools.
 */
export function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Public website routes */}
        <Route element={<SiteLayout fullBleed />}>
          <Route path="/" element={<LandingPage />} />
        </Route>

        <Route element={<SiteLayout />}>
          <Route path="/rating" element={<RatingPage />} />
          <Route path="/faqs" element={<FaqsPage />} />
          <Route path="/blogs" element={<BlogsPage />} />
          <Route path="/blogs/:slug" element={<BlogPostPage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/sign-in" element={<SignInRoute />} />
          <Route path="/login" element={<Navigate to="/sign-in" replace />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/data-sources" element={<DataSourcesPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Interactive product intelligence app routes */}
        <Route element={<AppLayout fullBleed />}>
          <Route path="/app" element={<HomePage />} />
          <Route path="/product/:barcode" element={<ProductDetailsPage />} />
        </Route>

        <Route element={<AppLayout />}>
          <Route path="/search" element={<SearchPage />} />
          <Route path="/scan" element={<ScannerPage />} />
          <Route path="/scanner" element={<Navigate to="/scan" replace />} />
          <Route path="/product/:barcode/analysis" element={<ProductAnalysisRedirect />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/alternatives" element={<AlternativesPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/submit" element={<SubmitProductPage />} />
          </Route>

          <Route element={<ProtectedRoute requireAdmin />}>
            <Route path="/admin" element={<AdminReviewPage />} />
          </Route>

          {import.meta.env.DEV && <Route path="/dev/tokens" element={<TokenSheet />} />}
        </Route>
      </Routes>
    </>
  )
}

function SignInRoute() {
  return <LoginPage />
}
