/**
 * Business details that appear on the public site.
 *
 * Kept in one file rather than inline in components so there is a single place
 * to correct them -- these are placeholders and every one of them needs the
 * client's real values before this goes anywhere public.
 */
export const siteConfig = {
  businessName: 'Marcus Hellwege Landscapes',
  heroHeadline: 'Outdoor spaces, built to last',
  tagline: 'Patios, walls, walkways and planting, designed around your property.',
  /** About section on the home page. Hidden while empty. */
  aboutText: '',
  phone: '(555) 123-4567',
  /** Digits only, for the tel: link. */
  phoneHref: '+15551234567',
  address: {
    street: '123 Example Road',
    city: 'Your Town',
    state: 'ST',
    zip: '00000',
  },
  /** Shown in the footer and used for the mailto: link. Optional. */
  email: 'info@example.com',
  hours: 'Mon-Fri, 8am-5pm',
} as const
