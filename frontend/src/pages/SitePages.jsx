import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SITE } from '@/config/site'
import { usePageMeta } from '@/hooks/usePageMeta'

function SiteStubShell({ pageTitle, metaDescription, heading, lead, children }) {
  usePageMeta(pageTitle, metaDescription)

  return (
    <Card className="mx-auto max-w-3xl gap-4">
      <h1 className="font-heading text-report-mobile text-ink tablet:text-report-desktop">
        {heading}
      </h1>
      <p className="text-body text-text-2">{lead}</p>
      {children}
    </Card>
  )
}

/**
 * Public landing page stub at `/`.
 */
export function LandingPage() {
  usePageMeta('Home', SITE.description)

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <Card className="gap-5 bg-indigo-tint border-hero-border">
        <p className="text-caption font-semibold uppercase tracking-wider text-indigo">
          {SITE.name}
        </p>
        <h1 className="font-heading text-home-mobile text-ink desktop:text-home-desktop">
          {SITE.tagline}
        </h1>
        <p className="max-w-xl text-body text-text-2">{SITE.description}</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" size="lg" asChild>
            <Link to="/app">Open the app</Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link to="/rating">How labels are checked</Link>
          </Button>
        </div>
      </Card>
    </section>
  )
}

export function RatingPage() {
  return (
    <SiteStubShell
      pageTitle="Rating"
      heading="How labels are checked"
      lead={`Understand how ${SITE.name} presents nutrition thresholds, ingredient matches, and allergen states without arbitrary scores.`}
    />
  )
}

export function FaqsPage() {
  return (
    <SiteStubShell
      pageTitle="FAQs"
      heading="Frequently asked questions"
      lead={`Answers about barcode lookup coverage, missing label data, and privacy in ${SITE.name}.`}
    />
  )
}

export function BlogsPage() {
  return (
    <SiteStubShell
      pageTitle="Blogs"
      heading="Label reading guides"
      lead={`Guides on reading packaged food ingredients, measurements, and allergen declarations from ${SITE.name}.`}
    >
      <div className="pt-2">
        <Button variant="secondary" asChild>
          <Link to="/blogs/understanding-allergen-labels">
            Read: Understanding allergen declarations
          </Link>
        </Button>
      </div>
    </SiteStubShell>
  )
}

export function BlogPostPage() {
  const { slug } = useParams()
  const formattedTitle = slug
    ? slug
        .split('-')
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
    : 'Label guide'

  return (
    <SiteStubShell
      pageTitle={formattedTitle}
      heading={formattedTitle}
      lead={`Guide published on ${SITE.name}. Full editorial article content will appear here.`}
    >
      <div className="pt-2">
        <Button variant="secondary" asChild>
          <Link to="/blogs">Back to all blogs</Link>
        </Button>
      </div>
    </SiteStubShell>
  )
}

export function FeedbackPage() {
  return (
    <SiteStubShell
      pageTitle="Feedback"
      heading="Share feedback"
      lead={`Help improve ${SITE.name} by reporting label discrepancies or requesting features.`}
    />
  )
}

export function ContactPage() {
  return (
    <SiteStubShell
      pageTitle="Contact"
      heading={`Contact ${SITE.name}`}
      lead="Questions about product records, attributions, or partnerships."
    >
      {(SITE.contactEmail || SITE.phone) && (
        <div className="space-y-1 text-caption text-text-2">
          {SITE.contactEmail && <p>Email: {SITE.contactEmail}</p>}
          {SITE.phone && <p>Phone: {SITE.phone}</p>}
        </div>
      )}
    </SiteStubShell>
  )
}

export function PrivacyPage() {
  return (
    <SiteStubShell
      pageTitle="Privacy policy"
      heading="Privacy policy"
      lead={`How ${SITE.name} handles account profiles, declared allergies, and scan history.`}
    />
  )
}

export function TermsPage() {
  return (
    <SiteStubShell
      pageTitle="Terms"
      heading="Terms of use"
      lead={`Terms governing access to ${SITE.name}.`}
    />
  )
}

export function DataSourcesPage() {
  return (
    <SiteStubShell
      pageTitle="Data sources"
      heading="Data sources"
      lead={`${SITE.name} retrieves packaged product metadata from ${SITE.dataSource.name} alongside user-submitted records pending review.`}
    >
      <div className="pt-2">
        <Button
          variant="secondary"
          href={SITE.dataSource.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Visit {SITE.dataSource.name}
        </Button>
      </div>
    </SiteStubShell>
  )
}
