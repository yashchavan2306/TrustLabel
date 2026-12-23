import { Chip } from '@/components/ui/chip'
import { cn } from '@/lib/utils'

/**
 * Key-value list row with left label, right Chip (or custom content), 12px vertical padding,
 * and optional 1px top divider (hide on the first row).
 *
 * @param {{
 *   label: import('react').ReactNode,
 *   chipLabel?: string,
 *   chipVariant?: 'amber' | 'teal' | 'coral' | 'slate' | 'violet' | 'dashed' | 'ink',
 *   chipIcon?: import('react').ComponentType<{ className?: string, strokeWidth?: number }>,
 *   showDivider?: boolean,
 *   className?: string,
 *   children?: import('react').ReactNode,
 * }} props
 */
function Row({
  label,
  chipLabel,
  chipVariant = 'slate',
  chipIcon,
  showDivider = true,
  className,
  children,
  ...props
}) {
  return (
    <div
      data-slot="row"
      data-divider={showDivider ? 'true' : 'false'}
      className={cn(
        'flex items-center justify-between gap-3 py-[12px]',
        showDivider && 'border-t border-divider',
        className,
      )}
      {...props}
    >
      <span className="text-body text-ink">{label}</span>
      {chipLabel !== undefined ? (
        <Chip variant={chipVariant} icon={chipIcon}>
          {chipLabel}
        </Chip>
      ) : (
        children
      )}
    </div>
  )
}

export { Row }
