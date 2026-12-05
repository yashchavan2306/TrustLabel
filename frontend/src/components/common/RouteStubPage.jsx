/**
 * Reusable placeholder view for routes implemented in upcoming frontend tasks.
 */
export function RouteStubPage({ title, description, routeLabel }) {
  return (
    <section className="mx-auto max-w-2xl rounded-xl border border-border bg-card p-6 shadow-xs">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {routeLabel}
      </p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-card-foreground">
        {title}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{description}</p>
    </section>
  )
}
