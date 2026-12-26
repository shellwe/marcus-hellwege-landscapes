import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import type { Photo } from '@/types'

interface LightboxProps {
  photos: Photo[]
  /** Index into `photos` of the photo currently shown. */
  index: number
  onIndexChange: (index: number) => void
  onClose: () => void
}

/** How far a touch has to travel before it counts as a swipe, in px. */
const SWIPE_THRESHOLD = 50

export function Lightbox({ photos, index, onIndexChange, onClose }: LightboxProps) {
  const photo = photos[index]
  const containerRef = useRef<HTMLDivElement>(null)
  const touchStartX = useRef<number | null>(null)

  // Wrap around at both ends: from the last photo, "next" returns to the first.
  // Less jarring than a dead button, and there are rarely enough photos for
  // someone to lose track of where they started.
  function step(delta: number) {
    onIndexChange((index + delta + photos.length) % photos.length)
  }

  useEffect(() => {
    // Move focus into the dialog so Escape and the arrow keys work without the
    // viewer clicking first, and so screen readers announce it.
    containerRef.current?.focus()
  }, [])

  useEffect(() => {
    // Stop the page behind from scrolling while the lightbox is open.
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowRight') step(1)
      if (event.key === 'ArrowLeft') step(-1)
    }
    // On window rather than the element: keeps working if focus lands on one
    // of the buttons inside.
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  if (!photo) return null

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={photo.altText || 'Enlarged photo'}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex flex-col bg-black/95 outline-none"
      // A click on the backdrop closes; clicks on the figure below stop
      // propagating so clicking the photo itself doesn't dismiss it.
      onClick={onClose}
      onTouchStart={(e) => {
        touchStartX.current = e.changedTouches[0].clientX
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return
        const travelled = e.changedTouches[0].clientX - touchStartX.current
        touchStartX.current = null
        if (Math.abs(travelled) < SWIPE_THRESHOLD) return
        // Swiping left (negative) moves forward, matching every photo app.
        step(travelled < 0 ? 1 : -1)
      }}
    >
      <div className="flex justify-end p-4">
        <button
          type="button"
          aria-label="Close"
          className="rounded-md p-2 text-white/80 hover:bg-white/10 hover:text-white"
          onClick={onClose}
        >
          <X />
        </button>
      </div>

      <figure
        className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-4 pb-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex min-h-0 w-full flex-1 items-center justify-center">
          {photos.length > 1 && (
            <button
              type="button"
              aria-label="Previous photo"
              // Buttons on wide viewports; small viewports swipe instead.
              className="absolute left-0 hidden rounded-full bg-white/10 p-3 text-white hover:bg-white/20 md:block"
              onClick={() => step(-1)}
            >
              <ChevronLeft />
            </button>
          )}

          {/*
            Which file loads is decided by a CSS media query, not by JavaScript
            and not by sniffing the device. <picture> means the browser fetches
            exactly one of them: the 2400px full image on wide viewports, the
            1000px thumbnail on phones, where the extra detail is invisible and
            would only cost bandwidth.
          */}
          {/* display:contents so the <img> becomes the flex child directly
              and its max-h-full resolves against this container. Without it
              <picture> is an inline box with no height to measure against,
              and the image overflows past the caption below. */}
          <picture className="contents">
            <source media="(min-width: 768px)" srcSet={photo.fullUrl} />
            <img
              src={photo.thumbnailUrl}
              alt={photo.altText || 'Enlarged photo'}
              className="max-h-full max-w-full object-contain"
            />
          </picture>

          {photos.length > 1 && (
            <button
              type="button"
              aria-label="Next photo"
              className="absolute right-0 hidden rounded-full bg-white/10 p-3 text-white hover:bg-white/20 md:block"
              onClick={() => step(1)}
            >
              <ChevronRight />
            </button>
          )}
        </div>

        {/*
          Captions render only here, never on the grid. Most photos have none,
          so this element is absent rather than an empty reserved strip --
          nothing below it shifts between a captioned and uncaptioned photo
          because there is nothing below it.
        */}
        {photo.caption && (
          <figcaption className="max-w-2xl text-center text-sm text-white/80">
            {photo.caption}
          </figcaption>
        )}

        <p className="text-xs text-white/50">
          {index + 1} of {photos.length}
        </p>
      </figure>
    </div>
  )
}
