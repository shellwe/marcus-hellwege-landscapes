import { PageHero } from '@/components/public/PageHero'
import { SiteFooter } from '@/components/public/SiteFooter'
import { SiteHeader } from '@/components/public/SiteHeader'
import { siteConfig } from '@/siteConfig'

/**
 * Shown when the categories request fails outright -- API down, DNS trouble,
 * droplet rebooting. Everything here is bundled into the JS/CSS build, so it
 * renders with no network at all beyond the page itself: no live nav, no R2
 * images, no API calls. The point is that a visitor still sees a real business
 * with a phone number rather than an error.
 *
 * It carries `public-theme` itself because it renders *instead of*
 * PublicLayout, not inside it.
 */
export function FallbackHome() {
  return (
    <div className="public-theme flex min-h-dvh flex-col bg-background text-foreground">
      {/* No categories to link to, so the header is just the name and phone. */}
      <SiteHeader categories={[]} />
      <main className="flex-1">
        <PageHero
          size="full"
          title={siteConfig.heroHeadline}
          paragraph="Our photo gallery is temporarily unavailable. Please call or email us and we'll be glad to talk through your project."
        />
      </main>
      <SiteFooter flush />
    </div>
  )
}
