import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { HeroBackground } from '@/components/public/HeroBackground'

interface PageHeroProps {
  title: string
  paragraph?: string
  /** Usually the first featured photo; a gradient stands in when absent. */
  backgroundUrl?: string | null
  backgroundAlt?: string
  /** Replaces the Contact Us button when a page needs something else there. */
  action?: ReactNode
}

/**
 * Full-height hero shared by every public page: photograph, then the title and
 * paragraph in a frosted panel on top of it.
 *
 * The panel exists because the text sits over a photograph we don't control --
 * a client can upload a bright sky or a pale patio at any time. A gradient
 * scrim alone can't guarantee legibility against every image, so the copy gets
 * its own translucent, blurred backing that stays dark regardless.
 *
 * The site header is positioned over this section, which is why there is top
 * padding here rather than a margin on the header.
 */
export function PageHero({
  title,
  paragraph,
  backgroundUrl,
  backgroundAlt = '',
  action,
}: PageHeroProps) {
  return (
    <section className="relative flex min-h-[clamp(380px,55vw,640px)] flex-col justify-end overflow-hidden">
      <HeroBackground src={backgroundUrl} alt={backgroundAlt} />

      {/* Darkest at the top, behind the nav, and again at the bottom behind
          the panel; lighter through the middle so the photo still reads. */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/20 to-black/60" />

      <div className="relative mx-auto w-full max-w-4xl px-6 pt-24 pb-10 sm:pt-28 sm:pb-14">
        <div className="rounded-2xl border border-white/25 bg-black/35 p-6 text-white shadow-lg backdrop-blur-md sm:p-8">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {title}
          </h1>

          {paragraph && (
            <p className="mt-4 text-base leading-relaxed text-white/90 sm:text-lg">
              {paragraph}
            </p>
          )}

          <div className="mt-6">
            {action ?? (
              <Button
                size="lg"
                onClick={() => {
                  document
                    .getElementById('contact')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
              >
                Contact Us
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
