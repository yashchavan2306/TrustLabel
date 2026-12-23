import { cva } from 'class-variance-authority'
import { IconBox } from '@/components/ui/icon-box'
import { cn } from '@/lib/utils'

const tileVariants = cva(
  'flex min-w-0 flex-col gap-3 rounded-tile border border-border p-4 tablet:p-5',
  {
    variants: {
      variant: {
        amber: 'bg-tile-amber-bg',
        coral: 'bg-tile-coral-bg',
        indigo: 'bg-tile-indigo-bg',
        teal: 'bg-tile-teal-bg',
      },
    },
    defaultVariants: {
      variant: 'amber',
    },
  },
)

/**
 * Summary snapshot tile with 36px IconBox, 14px label, and 17px weight-600 value.
 *
 * @param {{
 *   variant?: 'amber' | 'coral' | 'indigo' | 'teal',
 *   icon?: import('react').ComponentType<{ className?: string, strokeWidth?: number }>,
 *   label: string,
 *   value: import('react').ReactNode,
 *   className?: string,
 * }} props
 */
function Tile({ variant = 'amber', icon, label, value, className, ...props }) {
  return (
    <div
      data-slot="tile"
      data-variant={variant}
      className={cn(tileVariants({ variant, className }))}
      {...props}
    >
      <IconBox variant={variant} size="sm" icon={icon} />
      <div className="min-w-0 space-y-0.5">
        <p className="text-caption text-text-2">{label}</p>
        <p className="break-words text-tile-value font-semibold text-ink">{value}</p>
      </div>
    </div>
  )
}

export { Tile, tileVariants }
