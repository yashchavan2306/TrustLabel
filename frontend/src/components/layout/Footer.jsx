import { LimitationsNotice } from '@/components/common/LimitationsNotice'

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-muted/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:px-6">
        <LimitationsNotice />
        <div className="flex flex-col justify-between gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>
            Contains data from{' '}
            <a
              href="https://world.openfoodfacts.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-foreground"
            >
              Open Food Facts
            </a>{' '}
            (ODbL) and product images by Open Food Facts contributors (CC-BY-SA).
          </p>
          <p>Food Intelligence Platform — Transparent label insights</p>
        </div>
      </div>
    </footer>
  )
}
