import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/api'
import { fallbackSettings } from '@/siteConfig'
import type { SiteSettings } from '@/types'

export const settingsKey = ['settings']

/**
 * The owner's text and contact details. `isReady` is false only until the first
 * answer: PublicLayout waits for it so nobody sees an old phone number flash up.
 * After a first failed attempt the built-in values are used straight away,
 * instead of leaving visitors waiting through the retries.
 */
export function useSiteSettings() {
  const query = useQuery<SiteSettings>({
    queryKey: settingsKey,
    queryFn: () => apiFetch('/api/settings'),
  })

  return {
    settings: query.data ?? fallbackSettings,
    isReady: query.data !== undefined || query.failureCount > 0,
  }
}

/** "(555) 123-4567" -> "tel:+15551234567". Built from what is displayed, so the two can't disagree. */
export function phoneLink(phone: string) {
  // An extension can't be dialled as part of the number.
  const digits = phone.replace(/(x|ext).*$/i, '').replace(/\D/g, '')
  if (digits.length === 10) return `tel:+1${digits}`
  return phone.trim().startsWith('+') || digits.length === 11
    ? `tel:+${digits}`
    : `tel:${digits}`
}
