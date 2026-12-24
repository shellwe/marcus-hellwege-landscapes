import { SiteImage } from '@/components/public/SiteImage'

interface HeroBackgroundProps {
  /** The category's first featured photo, when it has one. */
  src?: string | null
  alt?: string
}

/**
 * The backdrop behind a page hero: the supplied photograph when there is one,
 * otherwise a painted gradient.
 *
 * Deliberately a gradient rather than a bundled stand-in photograph. There is
 * no honest fallback image yet -- a generic stock shot would misrepresent the
 * client's work -- and what used to sit here was the Vite starter graphic, a
 * 343x361 indexed PNG stretched across the full width of the page.
 *
 * When a real photograph arrives, save it as `src/assets/hero.webp`, import it
 * here and use it in place of the gradient. WebP rather than PNG: this is a
 * full-bleed photograph with nothing behind it, so there is nothing for
 * transparency to reveal, and WebP is both smaller and what the upload
 * pipeline already produces for every other image on the site.
 */
export function HeroBackground({ src, alt = '' }: HeroBackgroundProps) {
  if (src) {
    return (
      <SiteImage
        src={src}
        alt={alt}
        // Eager, unlike the grid thumbnails: this is the largest element above
        // the fold, and lazy-loading it would hurt the PageSpeed score.
        loading="eager"
        className="absolute inset-0 size-full object-cover"
      />
    )
  }

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-[linear-gradient(155deg,#16301c_0%,#2c5531_42%,#6f8350_100%)]"
    />
  )
}
