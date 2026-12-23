import { Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { AdminReviewPage } from '@/pages/AdminReviewPage'
import { AlternativesPage } from '@/pages/AlternativesPage'
import { ComparePage } from '@/pages/ComparePage'
import { DashboardPage } from '@/pages/DashboardPage'
import { HistoryPage } from '@/pages/HistoryPage'
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ProductAnalysisPage } from '@/pages/ProductAnalysisPage'
import { ProductDetailsPage } from '@/pages/ProductDetailsPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { ScannerPage } from '@/pages/ScannerPage'
import { SearchPage } from '@/pages/SearchPage'
import { SignupPage } from '@/pages/SignupPage'
import { SubmitProductPage } from '@/pages/SubmitProductPage'
import { TokenSheet } from '@/pages/TokenSheet'
import { ProtectedRoute } from '@/routes/ProtectedRoute'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/scanner" element={<ScannerPage />} />
        <Route path="/product/:barcode" element={<ProductDetailsPage />} />
        <Route path="/product/:barcode/analysis" element={<ProductAnalysisPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/alternatives" element={<AlternativesPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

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

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
