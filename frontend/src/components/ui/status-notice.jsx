import { cva } from 'class-variance-authority'
import { Info } from 'lucide-react'
import { cn } from '@/lib/utils'

const statusNoticeVariants = cva('flex items-start gap-3 rounded-card border p-4 text-body', {
  variants: {
    variant: {
      amber: 'border-chip-amber-text/25 bg-chip-amber-bg text-chip-amber-text',
      teal: 'border-chip-teal-text/25 bg-chip-teal-bg text-chip-teal-text',
      coral: 'border-chip-coral-text/25 bg-chip-coral-bg text-chip-coral-text',
      slate: 'border-border bg-chip-slate-bg text-chip-slate-text',
      indigo: 'border-dashed border-indigo bg-indigo-wash text-ink',
    },
  },
  defaultVariants: {
    variant: 'slate',
  },
})

/**
 * Accessible status notice banner for stale, partial, error, empty, or info states.
 *
 * @param {{
 *   variant?: 'amber' | 'teal' | 'coral' | 'slate' | 'indigo',
 *   title?: string,
 *   description?: import('react').ReactNode,
 *   icon?: import('react').ComponentType<{ className?: string, strokeWidth?: number }>,
 *   role?: string,
 *   action?: import('react').ReactNode,
 *   className?: string,
 *   children?: import('react').ReactNode,
 * }} props
 */
function StatusNotice({
  variant = 'slate',
  title,
  description,
  icon: Icon = Info,
  role = 'status',
  action,
  className,
  children,
  ...props
}) {
  return (
    <div
      data-slot="status-notice"
      data-variant={variant}
      role={role}
      className={cn(statusNoticeVariants({ variant, className }))}
      {...props}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <div className="flex-1 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {description && <p className="text-caption leading-relaxed">{description}</p>}
        {children}
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  )
}

export { StatusNotice, statusNoticeVariants }
