import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { PageHero } from '@/components/public/PageHero'
import { PhotoGrid } from '@/components/public/PhotoGrid'
import { NotFoundPage } from '@/components/public/NotFoundPage'
import { apiFetch } from '@/api'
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
    retry: false,
  })

  const photos = useQuery<Photo[]>({
    queryKey: ['photos', 'category', category.data?.id],
    queryFn: () => apiFetch(`/api/photos/category/${category.data?.id}`),
    enabled: category.data !== undefined,
  })

  if (category.isPending) {
    return (
      <div className="flex min-h-[clamp(380px,55vw,640px)] items-center justify-center bg-foreground text-background">
        Loading...
      </div>
    )
  }

  // A 404 from the slug lookup means a wrong URL or a hidden category.
  if (category.isError) {
    return <NotFoundPage />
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

      <section className="mx-auto max-w-7xl px-6 py-12">
        {photos.isPending ? (
          <p className="py-12 text-center text-muted-foreground">Loading...</p>
        ) : (
          <PhotoGrid photos={list} />
        )}
      </section>
    </>
  )
}
