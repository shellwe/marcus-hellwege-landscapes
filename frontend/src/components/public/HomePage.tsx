import marcusUrl from '@/assets/marcus.webp'
import { useOutletContext } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CategoryCards } from '@/components/public/CategoryCards'
import { HeroButton, scrollToContact } from '@/components/public/HeroButton'
import { PageHero } from '@/components/public/PageHero'
import { PhotoGrid } from '@/components/public/PhotoGrid'
import { headingClass, sectionClass } from '@/components/public/styles'
import { apiFetch } from '@/api'
import { usePageTitle } from '@/usePageTitle'
import { useSiteSettings } from '@/useSiteSettings'
import type { Category, Photo } from '@/types'

export function HomePage() {
  usePageTitle()
  const { settings } = useSiteSettings()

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

  // The owner's pick, or the first featured photo if they haven't made one.
  const hero =
    photos.data?.find((photo) => photo.id === settings.heroPhotoId) ?? featured[0]

  return (
    <>
      <PageHero
        size="full"
        title={settings.heroHeadline}
        paragraph={settings.heroText}
        backgroundUrl={hero?.fullUrl ?? null}
        backgroundAlt={hero?.altText ?? ''}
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

      {settings.aboutText && (
        <section
          className={`${sectionClass} grid items-center gap-8 md:grid-cols-[5fr_7fr] md:gap-14 lg:gap-20`}
        >
          {/* Bundled with the site, so a plain <img>: SiteImage would count a
              failure here as the photo storage being down. */}
          <img
            src={marcusUrl}
            alt="Marcus Hellwege outside a house, holding an open project folder"
            width={1000}
            height={1250}
            loading="lazy"
            className="w-full max-w-md rounded-md"
          />
          <div>
            <h2 className={headingClass}>You&rsquo;ll be working with Marcus</h2>
            <p className="mt-5 max-w-[62ch] text-[17px] leading-relaxed whitespace-pre-line">
              {settings.aboutText}
            </p>
          </div>
        </section>
      )}
    </>
  )
}
