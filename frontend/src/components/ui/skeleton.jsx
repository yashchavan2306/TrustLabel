import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const skeletonVariants = cva('animate-pulse bg-divider', {
  variants: {
    variant: {
      text: 'h-4 w-full rounded-input-sm',
      card: 'h-32 w-full rounded-card',
      tile: 'h-24 w-full rounded-tile',
      circle: 'h-11 w-11 rounded-full',
    },
  },
  defaultVariants: {
    variant: 'text',
  },
})

/**
 * Shape-matched loading placeholder respecting prefers-reduced-motion.
 *
 * @param {{
 *   variant?: 'text' | 'card' | 'tile' | 'circle',
 *   className?: string,
 * }} props
 */
function Skeleton({ variant = 'text', className, ...props }) {
  return (
    <div
      data-slot="skeleton"
      data-variant={variant}
      aria-hidden="true"
      className={cn(skeletonVariants({ variant, className }))}
      {...props}
    />
  )
}

export { Skeleton, skeletonVariants }
