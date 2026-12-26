import { useQuery } from '@tanstack/react-query'
import { PageHero } from '@/components/public/PageHero'
import { PhotoGrid } from '@/components/public/PhotoGrid'
import { apiFetch } from '@/api'
import { usePageTitle } from '@/usePageTitle'
import { siteConfig } from '@/siteConfig'
import type { Photo } from '@/types'

export function HomePage() {
  usePageTitle()

  const photos = useQuery<Photo[]>({
    queryKey: ['photos', 'all'],
    queryFn: () => apiFetch('/api/photos'),
  })

  // Featured is filtered client-side rather than by a dedicated endpoint:
  // /api/photos already returns everything ordered by SortOrder, and this
  // deliberately includes featured photos from categories that are still
  // hidden -- a decision made earlier, on the grounds that marking a photo
  // featured is itself the intent to show it.
  const featured = (photos.data ?? []).filter((photo) => photo.isFeatured)

  return (
    <>
      <PageHero
        title={siteConfig.businessName}
        paragraph={siteConfig.tagline}
        backgroundUrl={featured[0]?.fullUrl ?? null}
        backgroundAlt={featured[0]?.altText ?? ''}
      />

      <section className="mx-auto max-w-7xl px-6 py-12">
        {photos.isPending ? (
          <p className="py-12 text-center text-muted-foreground">Loading...</p>
        ) : photos.isError && !photos.data ? (
          <p className="py-12 text-center text-muted-foreground">
            Our photos couldn&rsquo;t be loaded. Please try again shortly.
          </p>
        ) : (
          // Opens the lightbox in place rather than linking through to a
          // category page: a featured photo can belong to a hidden category,
          // whose public page would 404.
          <PhotoGrid photos={featured} />
        )}
      </section>
    </>
  )
}
