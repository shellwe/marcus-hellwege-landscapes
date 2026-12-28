import type { ReactNode } from 'react'
import { HeroBackground } from '@/components/public/HeroBackground'
import { HeroButton, scrollToContact } from '@/components/public/HeroButton'

interface PageHeroProps {
  title: string
  paragraph?: string
  /** Usually the first featured photo; a gradient stands in when absent. */
  backgroundUrl?: string | null
  backgroundAlt?: string
  /**
   * `full` nearly fills the screen, for the home page. `compact` is about half,
   * so a category's photos start above the fold.
   */
  size?: 'full' | 'compact'
  /** Replaces the contact button when a page needs something else there. */
  action?: ReactNode
}

/**
 * Hero shared by every public page: the photograph edge to edge, with the title
 * and text directly on it. Legibility comes from `.hero-scrim` in index.css.
 *
 * The site header is positioned over this section, hence the top padding.
 */
export function PageHero({
  title,
  paragraph,
  backgroundUrl,
  backgroundAlt = '',
  size = 'compact',
  action,
}: PageHeroProps) {
  const isFull = size === 'full'

  return (
    <section
      className={`relative isolate flex flex-col justify-end overflow-hidden bg-deep text-deep-foreground ${
        isFull ? 'min-h-[78svh] md:min-h-[min(88svh,860px)]' : 'min-h-[min(56svh,520px)]'
      }`}
    >
      <HeroBackground src={backgroundUrl} alt={backgroundAlt} />
      <div className="hero-scrim absolute inset-0" />

      <div
        className={`hero-copy hero-text relative mx-auto w-full max-w-7xl px-5 pt-32 sm:px-8 sm:pt-40 lg:px-12 ${
          isFull ? 'pb-10 md:pb-18' : 'pb-8 md:pb-12'
        }`}
      >
        <h1
          className={`font-display font-medium tracking-[-0.025em] text-balance ${
            isFull
              ? 'max-w-[13ch] text-[clamp(2.625rem,6.2vw,5rem)] leading-[1.02]'
              : 'text-[clamp(2.375rem,5vw,4rem)] leading-[1.05]'
          }`}
        >
          {title}
        </h1>

        {paragraph && (
          <p className="mt-5 max-w-[42ch] text-lg leading-normal text-pretty md:text-xl">
            {paragraph}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3">
          {action ?? <HeroButton onClick={scrollToContact}>Get in touch</HeroButton>}
        </div>
      </div>
    </section>
  )
}
