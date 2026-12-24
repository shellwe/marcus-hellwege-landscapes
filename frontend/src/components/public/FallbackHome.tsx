import { SiteFooter } from '@/components/public/SiteFooter'
import { HeroBackground } from '@/components/public/HeroBackground'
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
      <div className="relative flex min-h-[clamp(380px,55vw,640px)] flex-col justify-end overflow-hidden">
        <HeroBackground />
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/20 to-black/60" />

        {/* No nav: there are no categories to link to. The business name
            stands in for it, in the same bordered bar so the page doesn't
            look like a different site. */}
        <div className="absolute inset-x-0 top-0 mx-auto max-w-7xl px-6 pt-4">
          <div className="rounded-xl border border-white/25 bg-black/30 px-4 py-3 font-semibold tracking-tight text-white backdrop-blur-md">
            {siteConfig.businessName}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-4xl px-6 pt-24 pb-10 sm:pt-28 sm:pb-14">
          <div className="rounded-2xl border border-white/25 bg-black/35 p-6 text-white shadow-lg backdrop-blur-md sm:p-8">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {siteConfig.businessName}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-white/90 sm:text-lg">
              {siteConfig.tagline}
            </p>
            <p className="mt-4 text-sm text-white/75">
              Our photo gallery is temporarily unavailable. Please call or email
              us below and we&rsquo;ll be glad to talk through your project.
            </p>
          </div>
        </div>
      </div>

      <SiteFooter />
    </div>
  )
}
