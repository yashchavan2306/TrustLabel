import { useId, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AlertTriangle, Loader2, LogIn } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import { usePageMeta } from '@/hooks/usePageMeta'
import { MOCK_ADMIN_ACCOUNT, MOCK_DEMO_ACCOUNT } from '@/mocks/authFixtures'

export function LoginPage() {
  usePageMeta('Sign in')
  const { isAuthenticated, isMockAuth, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const emailId = useId()
  const passwordId = useId()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = location.state?.from?.pathname || '/dashboard'

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address.')
      return
    }
    if (!password) {
      setErrorMessage('Please enter your password.')
      return
    }

    setErrorMessage(null)
    setSubmitting(true)
    try {
      await signIn({ email: trimmedEmail, password })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to sign in. Please check your credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemoSignIn = async (account = MOCK_DEMO_ACCOUNT) => {
    setErrorMessage(null)
    setSubmitting(true)
    try {
      await signIn({
        email: account.email,
        password: account.password,
      })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to sign in to demo account.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>
            <h1 className="flex items-center gap-2 text-xl">
              <LogIn className="h-5 w-5 text-primary" aria-hidden="true" />
              Sign In
            </h1>
          </CardTitle>
          <CardDescription>
            Sign in to manage your declared allergies, dietary preferences, scan history, and
            personalized compatibility checks.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor={emailId} className="block text-sm font-medium text-foreground">
                Email address
              </label>
              <input
                id={emailId}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-h-[44px] w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={passwordId} className="block text-sm font-medium text-foreground">
                  Password
                </label>
                <Link
                  to="/reset-password"
                  className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id={passwordId}
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-[44px] w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
            </div>

            <Button type="submit" size="lg" disabled={submitting} className="min-h-[44px] w-full">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Sign In
            </Button>
          </form>

          {isMockAuth && (
            <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              <p>
                Mock mode active — demo user:{' '}
                <span className="font-mono text-foreground">{MOCK_DEMO_ACCOUNT.email}</span> /{' '}
                <span className="font-mono text-foreground">{MOCK_DEMO_ACCOUNT.password}</span>
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => handleDemoSignIn(MOCK_DEMO_ACCOUNT)}
                  className="min-h-[44px] w-full"
                >
                  Sign in as Demo User
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={() => handleDemoSignIn(MOCK_ADMIN_ACCOUNT)}
                  className="min-h-[44px] w-full"
                >
                  Sign in as Mock Admin
                </Button>
              </div>
            </div>
          )}

          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{' '}
            <Link
              to="/signup"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Create account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
