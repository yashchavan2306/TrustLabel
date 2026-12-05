import { Info } from 'lucide-react'

/**
 * Persistent, honest limitations notice required across product views and layout.
 */
export function LimitationsNotice({ className = '' }) {
  return (
    <div
      role="note"
      className={`flex items-start gap-2.5 rounded-lg border border-amber-300/70 bg-amber-50/80 px-4 py-3 text-sm text-amber-950 ${className}`}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
      <p className="leading-relaxed">
        <strong>Information notice:</strong> Reports summarize packaged-food label data from
        Open Food Facts and user-declared preferences. They are not medical advice, do not
        diagnose or prevent disease, and never guarantee that a product is safe or free from
        allergens.
      </p>
    </div>
  )
}
