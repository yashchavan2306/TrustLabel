import { useEffect } from 'react'
import { SITE } from '@/config/site'

/**
 * Update document title (`<Page> | <SITE.name>`) and meta description on mount/change.
 *
 * @param {string} [title] Page-specific title prefix.
 * @param {string} [description] Page-specific meta description (falls back to SITE.description).
 */
export function usePageMeta(title, description = SITE.description) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE.name}` : SITE.name

    let meta = document.querySelector('meta[name="description"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute('name', 'description')
      document.head.appendChild(meta)
    }
    meta.setAttribute('content', description || SITE.description)
  }, [title, description])
}
