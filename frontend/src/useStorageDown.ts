import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { Photo } from '@/types'

const IMAGE_FAILED_EVENT = 'site:image-failed'
const PROBE_TIMEOUT = 8000

/** SiteImage calls this once an image has failed every attempt. */
export function reportImageFailure() {
  window.dispatchEvent(new Event(IMAGE_FAILED_EVENT))
}

function loadImage(url: string) {
  return new Promise<void>((resolve, reject) => {
    const image = new Image()
    const timer = setTimeout(() => reject(new Error('timed out')), PROBE_TIMEOUT)
    image.onload = () => {
      clearTimeout(timer)
      resolve()
    }
    image.onerror = () => {
      clearTimeout(timer)
      reject(new Error('failed'))
    }
    // A unique address, so a copy in the browser cache can't hide an outage.
    image.src = `${url}?probe=${Date.now()}`
  })
}

/**
 * True once photo storage looks unreachable as a whole, as opposed to one file
 * being missing. Costs nothing while images are loading: only after one has
 * failed does it try three others, and any success means storage is fine.
 */
export function useStorageDown() {
  const queryClient = useQueryClient()
  const [isDown, setIsDown] = useState(false)

  useEffect(() => {
    let probing = false
    let cancelled = false

    async function probe() {
      if (probing) return
      probing = true

      // Whatever photo lists are already loaded, on whichever page this is.
      const urls = queryClient
        .getQueriesData<Photo[]>({ queryKey: ['photos'] })
        .flatMap(([, photos]) => photos ?? [])
        .map((photo) => photo.thumbnailUrl)
      // Newest last; spread the picks out rather than testing neighbours.
      const unique = [...new Set(urls)]
      const picks = [0, Math.floor(unique.length / 2), unique.length - 1]
        .map((index) => unique[index])
        .filter((url, index, all) => url && all.indexOf(url) === index)

      if (picks.length > 0) {
        try {
          await Promise.any(picks.map(loadImage))
        } catch {
          if (!cancelled) setIsDown(true)
        }
      }
      probing = false
    }

    window.addEventListener(IMAGE_FAILED_EVENT, probe)
    return () => {
      cancelled = true
      window.removeEventListener(IMAGE_FAILED_EVENT, probe)
    }
  }, [queryClient])

  return isDown
}
