import { useRef, useState } from 'react'
import { Lightbox } from '@/components/public/Lightbox'
import { SiteImage } from '@/components/public/SiteImage'
import type { Photo } from '@/types'

/** From this many photos, wide screens fit four to a row instead of three. */
const DENSE_FROM = 12

/** Must match the two sizes in the server's ImageProcessingService. */
const THUMBNAIL_WIDTH = 1000
const FULL_WIDTH = 2400

/**
 * Tells the browser how wide a tile is drawn so it can pick a file: the
 * thumbnail for ordinary tiles, the full image for the few large ones (the lead,
 * and any that stretch to fill the last row) where the thumbnail would look
 * soft. Mirrors the spans in index.css. Phones are deliberately told 50vw for
 * every tile, so they never download the full file for detail a phone can't show.
 */
function tileSizes(index: number, count: number) {
  const dense = count >= DENSE_FROM
  // A dense row left with three splits into ordinary-sized tiles, so only one
  // or two leftovers count as stretched there.
  const stretched = dense ? ({ 2: 1, 3: 2 }[count % 4] ?? 0) : count % 3

  let width = dense ? 390 : 400
  if (index === 0) width = dense ? 590 : 790
  else if (index >= count - stretched) width = stretched === 1 ? 1184 : 590

  return `(max-width: 767px) 50vw, ${width}px`
}

interface PhotoGridProps {
  photos: Photo[]
}

export function PhotoGrid({ photos }: PhotoGridProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const thumbnailRefs = useRef<(HTMLButtonElement | null)[]>([])

  function handleClose() {
    const lastViewed = openIndex
    setOpenIndex(null)

    // Return the viewer to the photo they were *last* looking at, not the one
    // they originally clicked -- they may have paged through several. Focus
    // as well as scroll, so keyboard users don't get dumped back at the top.
    if (lastViewed !== null) {
      requestAnimationFrame(() => {
        const thumbnail = thumbnailRefs.current[lastViewed]
        thumbnail?.scrollIntoView({ block: 'center', behavior: 'auto' })
        thumbnail?.focus()
      })
    }
  }

  if (photos.length === 0) {
    return (
      <p className="py-12 text-center text-muted-foreground">
        Photos of this work are coming soon.
      </p>
    )
  }

  return (
    <>
      <ul className={`photo-grid ${photos.length >= DENSE_FROM ? 'photo-grid-dense' : ''}`}>
        {photos.map((photo, index) => (
          <li key={photo.id}>
            {/*
              A real <button>, not a div with onClick: that gets keyboard
              focus, Enter/Space activation and screen-reader semantics for
              free, which is what "thumbnails are keyboard-tabbable" needs.
            */}
            <button
              type="button"
              ref={(element) => {
                thumbnailRefs.current[index] = element
              }}
              onClick={() => setOpenIndex(index)}
              className="group block size-full overflow-hidden bg-border rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              aria-label={`View larger: ${photo.altText || 'photo'}`}
            >
              <SiteImage
                src={photo.thumbnailUrl}
                alt={photo.altText}
                srcSet={`${photo.thumbnailUrl} ${THUMBNAIL_WIDTH}w, ${photo.fullUrl} ${FULL_WIDTH}w`}
                sizes={tileSizes(index, photos.length)}
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 group-hover:scale-103 motion-reduce:transition-none"
              />
            </button>
          </li>
        ))}
      </ul>

      {openIndex !== null && (
        <Lightbox
          photos={photos}
          index={openIndex}
          onIndexChange={setOpenIndex}
          onClose={handleClose}
        />
      )}
    </>
  )
}
