import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const cardVariants = cva(
  'flex flex-col gap-4 rounded-card border p-card-pad-mobile tablet:p-card-pad text-ink',
  {
    variants: {
      variant: {
        default: 'border-border bg-card',
        personal: 'border-dashed border-indigo bg-indigo-wash',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

/**
 * Flat DESIGN.md card container supporting default white surface and personal dashed wash.
 *
 * @param {{
 *   variant?: 'default' | 'personal',
 *   className?: string,
 *   children?: import('react').ReactNode,
 * }} props
 */
function Card({ className, variant = 'default', ...props }) {
  return (
    <div
      data-slot="card"
      data-variant={variant}
      className={cn(cardVariants({ variant, className }))}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        '@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 has-data-[slot=card-action]:grid-cols-[1fr_auto]',
        className,
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }) {
  return (
    <div
      data-slot="card-title"
      className={cn('leading-snug font-semibold text-ink', className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }) {
  return (
    <div
      data-slot="card-description"
      className={cn('text-caption text-muted', className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }) {
  return (
    <div
      data-slot="card-action"
      className={cn('col-start-2 row-span-2 row-start-1 self-start justify-self-end', className)}
      {...props}
    />
  )
}

function CardContent({ className, ...props }) {
  return <div data-slot="card-content" className={cn(className)} {...props} />
}

function CardFooter({ className, ...props }) {
  return (
    <div
      data-slot="card-footer"
      className={cn('flex items-center border-t border-divider pt-3', className)}
      {...props}
    />
  )
}

export {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  cardVariants,
}
