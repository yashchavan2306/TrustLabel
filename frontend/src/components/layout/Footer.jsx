import { Chip } from '@/components/ui/chip'
import { LimitationsNotice } from '@/components/common/LimitationsNotice'
import { SITE } from '@/config/site'
import { useHealth } from '@/hooks/useHealth'

function BackendStatusBadge() {
  const { data, isLoading, isError } = useHealth()

  if (isLoading) {
    return (
      <div className="flex items-center gap-2" aria-live="polite">
        <Chip variant="slate">Service: loading</Chip>
      </div>
    )
  }

  if (isError || data?.status !== 'ok') {
    return (
      <div className="flex items-center gap-2" aria-live="polite">
        <Chip variant="amber">Service: unreachable</Chip>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2" aria-live="polite">
      <Chip variant="teal">Service: ok</Chip>
    </div>
  )
}

/**
 * Global footer showing the persistent limitations notice, non-blocking backend health chip,
 * and Open Food Facts attribution links.
 */
export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="mx-auto flex max-w-container flex-col gap-4 px-container-x-tablet py-6 desktop:px-container-x">
        <LimitationsNotice />

        <div className="flex flex-col justify-between gap-3 text-caption text-muted desktop:flex-row desktop:items-center">
          <p className="leading-relaxed">
            Contains data from{' '}
            <a
              href="https://world.openfoodfacts.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo underline hover:text-ink"
            >
              Open Food Facts
            </a>
            , available under the{' '}
            <a
              href="https://opendatacommons.org/licenses/odbl/1-0/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo underline hover:text-ink"
            >
              Open Database License (ODbL)
            </a>
            . Individual contents are available under the{' '}
            <a
              href="https://opendatacommons.org/licenses/dbcl/1-0/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo underline hover:text-ink"
            >
              Database Contents License (DbCL)
            </a>
            , and product images by Open Food Facts contributors are under{' '}
            <a
              href="https://creativecommons.org/licenses/by-sa/3.0/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo underline hover:text-ink"
            >
              CC BY-SA 3.0
            </a>{' '}
            (see{' '}
            <a
              href="https://world.openfoodfacts.org/terms-of-use"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo underline hover:text-ink"
            >
              Open Food Facts Terms of Use
            </a>
            ).
          </p>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <BackendStatusBadge />
            <span className="text-caption text-muted">
              {SITE.name} — Transparent label insights
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
