import { useRef, useState } from 'react'
import { Lightbox } from '@/components/public/Lightbox'
import { SiteImage } from '@/components/public/SiteImage'
import type { Photo } from '@/types'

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
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3 sm:gap-4">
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
              className="group block w-full overflow-hidden rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              aria-label={`View larger: ${photo.altText || 'photo'}`}
            >
              <SiteImage
                src={photo.thumbnailUrl}
                alt={photo.altText}
                loading="lazy"
                className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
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
