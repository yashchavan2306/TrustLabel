import { cva } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-button text-[15px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4',
  {
    variants: {
      variant: {
        primary: 'bg-saffron font-semibold text-ink hover:bg-saffron/90',
        default: 'bg-saffron font-semibold text-ink hover:bg-saffron/90',
        secondary: 'border border-indigo bg-card font-medium text-indigo hover:bg-indigo-wash',
        outline: 'border border-indigo bg-card font-medium text-indigo hover:bg-indigo-wash',
        onDark: 'border border-on-dark-line bg-transparent font-medium text-card hover:bg-ink-2',
        link: 'bg-transparent font-medium text-indigo underline-offset-4 hover:underline',
        ghost: 'bg-transparent font-medium text-ink hover:bg-indigo-tint',
        destructive:
          'border border-chip-coral-text/30 bg-chip-coral-bg font-semibold text-chip-coral-text hover:bg-chip-coral-bg/80',
      },
      size: {
        default: 'min-h-[48px] px-5',
        sm: 'min-h-[44px] px-4 text-sm',
        lg: 'min-h-[52px] px-6',
      },
    },
    compoundVariants: [
      { variant: 'secondary', size: 'default', className: 'min-h-[44px]' },
      { variant: 'outline', size: 'default', className: 'min-h-[44px]' },
      { variant: 'onDark', size: 'default', className: 'min-h-[44px]' },
      { variant: 'link', size: 'default', className: 'min-h-[44px] px-2' },
      { variant: 'ghost', size: 'default', className: 'min-h-[44px] px-3' },
    ],
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  },
)

/**
 * Accessible token-driven button or anchor element.
 *
 * @param {{
 *   variant?: 'primary' | 'default' | 'secondary' | 'outline' | 'onDark' | 'link' | 'ghost' | 'destructive',
 *   size?: 'default' | 'sm' | 'lg',
 *   loading?: boolean,
 *   disabled?: boolean,
 *   asChild?: boolean,
 *   href?: string,
 *   className?: string,
 *   children?: import('react').ReactNode,
 * }} props
 */
function Button({
  className,
  variant = 'primary',
  size = 'default',
  loading = false,
  disabled = false,
  asChild = false,
  href,
  children,
  onClick,
  ...props
}) {
  const isDisabled = Boolean(disabled || loading)

  if (asChild) {
    return (
      <Slot.Root
        data-slot="button"
        data-variant={variant}
        data-size={size}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      >
        {children}
      </Slot.Root>
    )
  }

  if (href !== undefined) {
    return (
      <a
        data-slot="button"
        data-variant={variant}
        data-size={size}
        href={isDisabled ? undefined : href}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        onClick={(event) => {
          if (isDisabled) {
            event.preventDefault()
            return
          }
          onClick?.(event)
        }}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </a>
    )
  }

  return (
    <button
      type={props.type || 'button'}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      onClick={onClick}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}

export { Button, buttonVariants }
