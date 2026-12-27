import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { usePageMeta } from '@/hooks/usePageMeta'

/**
 * Catch-all 404 page rendered inside SiteLayout for unknown routes.
 */
export function NotFoundPage() {
  usePageMeta('Page not found')

  return (
    <Card className="mx-auto max-w-lg text-center">
      <p className="text-chip font-semibold uppercase tracking-widest text-muted">404</p>
      <h1 className="mt-2 font-heading text-report-mobile text-ink tablet:text-report-desktop">
        Page not found
      </h1>
      <p className="mt-2 text-body text-text-2">The route you requested does not exist.</p>
      <div className="mt-6 flex justify-center">
        <Button variant="primary" asChild>
          <Link to="/">Back to Home</Link>
        </Button>
      </div>
    </Card>
  )
}
