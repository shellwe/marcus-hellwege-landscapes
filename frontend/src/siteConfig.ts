import type { SiteSettings } from '@/types'

export const siteConfig = {
  businessName: 'Marcus Hellwege Landscapes',
} as const

/**
 * Shown only when the API can't be reached. Day to day the owner edits these in
 * the admin panel, and the live values come from /api/settings.
 *
 * If the phone number changes for good, change it here too: this is the number
 * visitors see during an outage.
 */
export const fallbackSettings: SiteSettings = {
  heroHeadline: 'Outdoor spaces, built to last',
  heroText: 'Patios, walls, walkways and planting, designed around your property.',
  heroPhotoId: null,
  aboutText: '',
  portraitUrl: null,
  phone: '(402) 804-6744',
  email: '',
  hours: '',
  street: '',
  city: '',
  state: '',
  zip: '',
}
