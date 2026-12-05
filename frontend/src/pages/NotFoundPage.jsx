import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-lg rounded-xl border border-border bg-card p-8 text-center shadow-xs">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">404</p>
      <h1 className="mt-2 text-2xl font-bold text-card-foreground">Page not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        The route you requested does not exist.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Back to Home
      </Link>
    </section>
  )
}
