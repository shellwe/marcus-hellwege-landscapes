import heroUrl from '@/assets/fallback/hero.webp'
import { AboutSection } from '@/components/public/AboutSection'
import { PageHero } from '@/components/public/PageHero'
import { PhotoGrid } from '@/components/public/PhotoGrid'
import { sectionClass, headingClass } from '@/components/public/styles'
import { useSiteSettings } from '@/useSiteSettings'
import type { Photo } from '@/types'

// Every numbered image in the folder, in order. To swap them, just replace the
// files: "2-artificial-turf-putting-green.webp" shows second, described as
// "artificial turf putting green".
const files = import.meta.glob<string>('../../assets/fallback/[0-9]*.webp', {
  eager: true,
  import: 'default',
})

const photos: Photo[] = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([path, url], index) => ({
    id: index,
    categoryId: 0,
    storageBaseName: '',
    thumbnailUrl: url,
    fullUrl: url,
    altText: path
      .replace(/^.*\/\d+-/, '')
      .replace(/\.webp$/, '')
      .replaceAll('-', ' '),
    caption: null,
    sortOrder: index,
    sequenceNumber: index,
    isFeatured: true,
    uploadedAt: '',
  }))

/**
 * Stands in for every public page when the API or the photo storage is down.
 * The images are part of the site build, so they load from our own server and
 * are only downloaded when this is shown. No galleries and no category links:
 * those would all be broken.
 */
export function FallbackHome() {
  const { settings } = useSiteSettings()

  return (
    <>
      <PageHero
        size="full"
        title={settings.heroHeadline}
        paragraph={settings.heroText}
        backgroundUrl={heroUrl}
      />
      <section className={sectionClass}>
        <h2 className={`mb-7 md:mb-10 ${headingClass}`}>Recent work</h2>
        <PhotoGrid photos={photos} />
        <p className="mt-6 max-w-[60ch] text-muted-foreground">
          Our full galleries are temporarily unavailable. Get in touch and
          we&rsquo;ll be glad to talk through your project.
        </p>
      </section>
      {/* No portraitUrl, so it uses the built-in photo. */}
      <AboutSection text={settings.aboutText} />
    </>
  )
}
