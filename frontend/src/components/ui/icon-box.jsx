import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const iconBoxVariants = cva('inline-flex shrink-0 items-center justify-center rounded-iconbox', {
  variants: {
    variant: {
      amber: 'bg-tile-amber-icon-box text-tile-amber-icon',
      coral: 'bg-tile-coral-icon-box text-tile-coral-icon',
      indigo: 'bg-tile-indigo-icon-box text-tile-indigo-icon',
      teal: 'bg-tile-teal-icon-box text-tile-teal-icon',
      scan: 'bg-chip-amber-bg text-mobile-scan-icon',
    },
    size: {
      sm: 'h-9 w-9',
      md: 'h-11 w-11',
    },
  },
  defaultVariants: {
    variant: 'indigo',
    size: 'sm',
  },
})

/**
 * Rounded square icon container matching DESIGN.md tile and mobile scan icon boxes.
 *
 * @param {{
 *   variant?: 'amber' | 'coral' | 'indigo' | 'teal' | 'scan',
 *   size?: 'sm' | 'md',
 *   icon?: import('react').ComponentType<{ className?: string, strokeWidth?: number }>,
 *   className?: string,
 * }} props
 */
function IconBox({ variant = 'indigo', size = 'sm', icon: Icon, className, children, ...props }) {
  return (
    <span
      data-slot="icon-box"
      data-variant={variant}
      data-size={size}
      className={cn(iconBoxVariants({ variant, size, className }))}
      {...props}
    >
      {Icon ? <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" /> : children}
    </span>
  )
}

export { IconBox, iconBoxVariants }
