import { LimitationsNotice } from '@/components/common/LimitationsNotice'

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-muted/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:px-6">
        <LimitationsNotice />
        <div className="flex flex-col justify-between gap-2 text-xs text-muted-foreground sm:flex-row sm:items-start">
          <p className="leading-relaxed">
            Contains data from{' '}
            <a
              href="https://world.openfoodfacts.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-foreground"
            >
              Open Food Facts
            </a>
            , available under the{' '}
            <a
              href="https://opendatacommons.org/licenses/odbl/1-0/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-foreground"
            >
              Open Database License (ODbL)
            </a>
            . Individual contents are available under the{' '}
            <a
              href="https://opendatacommons.org/licenses/dbcl/1-0/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-foreground"
            >
              Database Contents License (DbCL)
            </a>
            , and product images by Open Food Facts contributors are under{' '}
            <a
              href="https://creativecommons.org/licenses/by-sa/3.0/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-foreground"
            >
              CC BY-SA 3.0
            </a>{' '}
            (see{' '}
            <a
              href="https://world.openfoodfacts.org/terms-of-use"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-foreground"
            >
              Open Food Facts Terms of Use
            </a>
            ).
          </p>
          <p className="shrink-0">Food Intelligence Platform — Transparent label insights</p>
        </div>
      </div>
    </footer>
  )
}
