import { Info } from 'lucide-react'
import { StatusNotice } from '@/components/ui/status-notice'

/**
 * Persistent, honest limitations notice required across product views and footer.
 *
 * @param {object} props
 * @param {string} [props.className] Additional CSS classes.
 */
export function LimitationsNotice({ className = '' }) {
  return (
    <StatusNotice role="note" variant="slate" icon={Info} className={className}>
      Information from label data. Not medical advice or a safety guarantee. Missing data is not
      zero.
    </StatusNotice>
  )
}
