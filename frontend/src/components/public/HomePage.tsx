import { useOutletContext } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CategoryCards } from '@/components/public/CategoryCards'
import { HeroButton, scrollToContact } from '@/components/public/HeroButton'
import { PageHero } from '@/components/public/PageHero'
import { PhotoGrid } from '@/components/public/PhotoGrid'
import { apiFetch } from '@/api'
import { usePageTitle } from '@/usePageTitle'
import { siteConfig } from '@/siteConfig'
import type { Category, Photo } from '@/types'

const sectionClass = 'mx-auto max-w-7xl px-5 pt-16 sm:px-8 md:pt-24 lg:px-12 lg:pt-28'
const headingClass =
  'font-display text-[clamp(2rem,4vw,3rem)] leading-[1.08] font-medium tracking-[-0.015em] text-balance'

export function HomePage() {
  usePageTitle()

  // Fetched once by PublicLayout, for the nav.
  const categories = useOutletContext<Category[]>()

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
        size="full"
        title={siteConfig.heroHeadline}
        paragraph={siteConfig.tagline}
        backgroundUrl={featured[0]?.fullUrl ?? null}
        backgroundAlt={featured[0]?.altText ?? ''}
        action={
          <>
            <HeroButton onClick={scrollToContact}>Get in touch</HeroButton>
            <a
              href="#work"
              className="inline-flex min-h-11 items-center text-[17px] underline decoration-1 underline-offset-6"
            >
              See recent work
            </a>
          </>
        }
      />

      {categories.length > 0 && (
        <section className={sectionClass}>
          <h2 className={`mb-7 md:mb-10 ${headingClass}`}>What we build</h2>
          <CategoryCards categories={categories} photos={photos.data ?? []} />
        </section>
      )}

      <section id="work" className={sectionClass}>
        <h2 className={`mb-7 md:mb-10 ${headingClass}`}>Recent work</h2>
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

      {siteConfig.aboutText && (
        <section className={sectionClass}>
          <h2 className={headingClass}>You&rsquo;ll be working with Marcus</h2>
          <p className="mt-5 max-w-[62ch] text-[17px] leading-relaxed whitespace-pre-line">
            {siteConfig.aboutText}
          </p>
        </section>
      )}
    </>
  )
}
