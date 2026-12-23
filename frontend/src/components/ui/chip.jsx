import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const chipVariants = cva(
  'inline-flex w-fit shrink-0 items-center gap-1.5 rounded-chip px-[10px] py-[2px] text-chip whitespace-nowrap',
  {
    variants: {
      variant: {
        amber: 'bg-chip-amber-bg text-chip-amber-text',
        teal: 'bg-chip-teal-bg text-chip-teal-text',
        coral: 'bg-chip-coral-bg text-chip-coral-text',
        slate: 'bg-chip-slate-bg text-chip-slate-text',
        violet: 'bg-chip-violet-bg text-chip-violet-text',
        dashed:
          'border border-dashed border-chip-dashed-border bg-chip-dashed-bg text-chip-dashed-text',
        ink: 'bg-chip-ink-bg text-chip-ink-text',
      },
    },
    defaultVariants: {
      variant: 'slate',
    },
  },
)

/**
 * Semantic status pill driven strictly by DESIGN.md chip token pairs.
 *
 * @param {{
 *   variant?: 'amber' | 'teal' | 'coral' | 'slate' | 'violet' | 'dashed' | 'ink',
 *   icon?: import('react').ComponentType<{ className?: string, strokeWidth?: number }>,
 *   className?: string,
 *   children?: import('react').ReactNode,
 * }} props
 */
function Chip({ variant = 'slate', icon: Icon, className, children, ...props }) {
  return (
    <span
      data-slot="chip"
      data-variant={variant}
      className={cn(chipVariants({ variant, className }))}
      {...props}
    >
      {Icon && <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />}
      <span>{children}</span>
    </span>
  )
}

export { Chip, chipVariants }
