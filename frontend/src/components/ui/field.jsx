import { useId } from 'react'
import { cn } from '@/lib/utils'

/**
 * Accessible form field combining label, 50-52px rounded input, hint, and ARIA error wiring.
 *
 * @param {{
 *   label: string,
 *   id?: string,
 *   error?: string | null,
 *   hint?: string | null,
 *   leadingIcon?: import('react').ComponentType<{ className?: string, strokeWidth?: number }>,
 *   size?: 'md' | 'lg',
 *   disabled?: boolean,
 *   className?: string,
 *   inputClassName?: string,
 * }} props
 */
function Field({
  label,
  id,
  error = null,
  hint = null,
  leadingIcon: LeadingIcon,
  size = 'lg',
  disabled = false,
  className,
  inputClassName,
  ...inputProps
}) {
  const generatedId = useId()
  const inputId = id || generatedId
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ')

  return (
    <div data-slot="field" className={cn('space-y-1.5', className)}>
      <label htmlFor={inputId} className="block text-caption font-medium text-ink">
        {label}
      </label>

      <div className="relative flex items-center">
        {LeadingIcon && (
          <LeadingIcon
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted"
            strokeWidth={2}
            aria-hidden="true"
          />
        )}
        <input
          id={inputId}
          disabled={disabled}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            'w-full border bg-card px-3.5 text-body text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo disabled:cursor-not-allowed disabled:opacity-50',
            size === 'lg' ? 'min-h-[52px] rounded-input' : 'min-h-[50px] rounded-input-sm',
            LeadingIcon && 'pl-10',
            error ? 'border-chip-coral-text' : 'border-border',
            inputClassName,
          )}
          {...inputProps}
        />
      </div>

      {hint && !error && (
        <p id={hintId} className="text-caption text-muted">
          {hint}
        </p>
      )}

      {error && (
        <p id={errorId} role="alert" className="text-caption font-medium text-chip-coral-text">
          {error}
        </p>
      )}
    </div>
  )
}

export { Field }
