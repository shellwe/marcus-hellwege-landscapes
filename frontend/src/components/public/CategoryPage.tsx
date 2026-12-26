import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { PageHero } from '@/components/public/PageHero'
import { PhotoGrid } from '@/components/public/PhotoGrid'
import { NotFoundPage } from '@/components/public/NotFoundPage'
import { HeroButton } from '@/components/public/HeroButton'
import { ApiError, apiFetch } from '@/api'
import { usePageTitle } from '@/usePageTitle'
import type { Category, Photo } from '@/types'

export function CategoryPage() {
  const { slug } = useParams()

  // The public route is keyed on slug (human-readable, good for SEO) but the
  // photos endpoint takes an id, so this is a dependent pair: look the
  // category up by slug first, then fetch its photos once we have the id.
  const category = useQuery<Category>({
    queryKey: ['categories', 'slug', slug],
    queryFn: () => apiFetch(`/api/categories/slug/${slug}`),
    enabled: Boolean(slug),
    // A 404 here means the slug is wrong or the category is hidden. Retrying
    // won't change either, and it delays showing the not-found message.
    // Anything else may be a blip, so it gets the usual few attempts.
    retry: (count, error) =>
      !(error instanceof ApiError && error.status === 404) && count < 3,
  })

  usePageTitle(category.data?.title)

  const photos = useQuery<Photo[]>({
    queryKey: ['photos', 'category', category.data?.id],
    queryFn: () => apiFetch(`/api/photos/category/${category.data?.id}`),
    enabled: category.data !== undefined,
  })

  if (category.isPending) {
    return (
      <div className="flex min-h-[min(56svh,520px)] items-center justify-center bg-deep text-deep-foreground">
        Loading...
      </div>
    )
  }

  // Keyed on missing data rather than isError, so a failed background refetch
  // leaves an already loaded page alone.
  if (!category.data) {
    if (category.error instanceof ApiError && category.error.status === 404) {
      return <NotFoundPage />
    }
    return (
      <PageHero
        title="This page couldn't be loaded"
        paragraph="Something went wrong on our side. Please try again."
        action={
          <HeroButton onClick={() => category.refetch()}>Try again</HeroButton>
        }
      />
    )
  }

  const list = photos.data ?? []
  // The hero is derived, not stored: first featured photo in sort order, then
  // any photo, then the bundled fallback image inside PageHero. This is the
  // fallback decision CLAUDE.md flagged for Phase 2.
  const heroPhoto = list.find((photo) => photo.isFeatured) ?? list[0] ?? null

  return (
    <>
      <PageHero
        title={category.data.title}
        paragraph={category.data.paragraphText}
        backgroundUrl={heroPhoto?.fullUrl ?? null}
        backgroundAlt={heroPhoto?.altText ?? ''}
      />

      <section className="mx-auto max-w-7xl px-5 pt-8 sm:px-8 md:pt-14 lg:px-12">
        {photos.isPending ? (
          <p className="py-12 text-center text-muted-foreground">Loading...</p>
        ) : photos.isError && !photos.data ? (
          <p className="py-12 text-center text-muted-foreground">
            These photos couldn&rsquo;t be loaded. Please try again shortly.
          </p>
        ) : (
          <PhotoGrid photos={list} />
        )}
      </section>
    </>
  )
}
