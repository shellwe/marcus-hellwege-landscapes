import { useEffect, useState } from 'react'
import { reportImageFailure } from '@/useStorageDown'

interface SiteImageProps {
  src: string
  alt: string
  className?: string
  /** Sharper file for wherever `sizes` says the image is drawn large. */
  srcSet?: string
  sizes?: string
  /** Hero images load eagerly; grid thumbnails stay lazy for PageSpeed. */
  loading?: 'eager' | 'lazy'
}

const MAX_ATTEMPTS = 3

/**
 * An <img> that retries a couple of times before giving up.
 *
 * Every image comes from R2 over the public internet, so a single dropped
 * request shouldn't leave a permanent hole in the grid. The retry works by
 * changing the `key`-ish cache-busting suffix, which forces the browser to
 * re-request rather than serve its cached failure.
 *
 * After the last attempt it renders a neutral placeholder instead of a broken
 * image icon -- "gives up gracefully" rather than looking broken.
 */
export function SiteImage({
  src,
  alt,
  className,
  srcSet,
  sizes,
  loading = 'lazy',
}: SiteImageProps) {
  const [attempt, setAttempt] = useState(0)
  const [failed, setFailed] = useState(false)

  // Reset when the source changes, or a previously failed image would stay
  // failed after navigating to a different photo.
  useEffect(() => {
    setAttempt(0)
    setFailed(false)
  }, [src])

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-muted text-xs text-muted-foreground ${className ?? ''}`}
        role="img"
        aria-label={alt}
      >
        Image unavailable
      </div>
    )
  }

  return (
    <img
      // The retry counter in the URL is what makes the browser try again.
      src={attempt === 0 ? src : `${src}?retry=${attempt}`}
      // Dropped on retry: a srcSet overrides src, so the retry would otherwise
      // ask for the very file that just failed.
      srcSet={attempt === 0 ? srcSet : undefined}
      sizes={sizes}
      alt={alt}
      loading={loading}
      fetchPriority={loading === 'eager' ? 'high' : undefined}
      className={className}
      onError={() => {
        if (attempt + 1 < MAX_ATTEMPTS) {
          setAttempt((n) => n + 1)
        } else {
          setFailed(true)
          reportImageFailure()
        }
      }}
    />
  )
}
