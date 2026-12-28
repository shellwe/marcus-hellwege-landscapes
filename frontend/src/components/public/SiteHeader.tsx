import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import logoUrl from '@/assets/logo.webp'
import { scrollToContact } from '@/components/public/HeroButton'
import { phoneLink, useSiteSettings } from '@/useSiteSettings'
import type { Category } from '@/types'

interface SiteHeaderProps {
  /** Visible categories, already ordered by the API. */
  categories: Category[]
}

/** More than this and wide screens list them under "Our work" instead. */
const MAX_INLINE_LINKS = 4

const itemClass =
  'min-h-11 items-center text-[15px] font-medium whitespace-nowrap underline-offset-6 hover:underline'

/**
 * Sits on top of the hero photograph, which runs to the very top of the page.
 * The light text is only legible because every public page has a hero behind it,
 * and `.hero-scrim` darkens the strip under this bar whatever the photo.
 */
export function SiteHeader({ categories }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()
  const { settings } = useSiteSettings()

  const showInline = categories.length <= MAX_INLINE_LINKS
  const isOnCategory = categories.some((category) => pathname === `/${category.slug}`)

  useEffect(() => {
    if (!menuOpen) return

    function onPointerDown(event: PointerEvent) {
      if (!headerRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      toggleRef.current?.focus()
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  return (
    <header ref={headerRef} className="absolute inset-x-0 top-0 z-40 text-deep-foreground">
      <div className="hero-text relative mx-auto flex max-w-7xl items-center gap-4 px-5 py-5.5 sm:px-8 lg:gap-7 lg:px-12">
        {/* On a light tab because the logo's dark green lettering disappears
            against the hero. It hangs below the bar rather than stretching it,
            so PageHero's top padding must stay taller than the tab. */}
        <Link
          to="/"
          className="relative mr-auto h-11 w-[119px] shrink-0 rounded-b-lg focus-visible:outline-none sm:w-[165px] [&:focus-visible>img]:ring-3 [&:focus-visible>img]:ring-deep-foreground"
        >
          <img
            src={logoUrl}
            alt="Flora Landscaping home"
            width={477}
            height={400}
            className="absolute -top-5.5 left-0 h-24 w-auto max-w-none rounded-b-lg bg-background px-3 pt-2 pb-2.5 shadow-md sm:h-33 sm:px-4 sm:pt-2.5 sm:pb-3"
          />
        </Link>

        {/* API-driven: adding a category in the admin panel puts it here. */}
        {showInline && categories.length > 0 && (
          <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
            {categories.map((category) => (
              <NavLink
                key={category.id}
                to={`/${category.slug}`}
                className={`inline-flex aria-[current=page]:underline ${itemClass}`}
              >
                {category.title}
              </NavLink>
            ))}
          </nav>
        )}

        {/* Phones only: that's where a tap can start the call. Everywhere else
            the number is in the footer. */}
        <a
          href={phoneLink(settings.phone)}
          aria-label={`Call ${settings.phone}`}
          className="inline-flex min-h-11 items-center rounded-lg border border-deep-foreground/50 px-4 text-[15px] font-medium hover:bg-deep-foreground/15 md:hidden"
        >
          Call
        </a>

        {categories.length > 0 && (
          <button
            ref={toggleRef}
            type="button"
            className={`inline-flex gap-1.5 ${itemClass} ${showInline ? 'lg:hidden' : ''}`}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="lg:hidden">{menuOpen ? 'Close' : 'Menu'}</span>
            <span className={`max-lg:hidden ${isOnCategory ? 'underline' : ''}`}>Our work</span>
            <ChevronDown
              aria-hidden="true"
              className={`size-4 transition-transform max-lg:hidden motion-reduce:transition-none ${menuOpen ? 'rotate-180' : ''}`}
            />
          </button>
        )}

        <button
          type="button"
          className={`hidden lg:inline-flex ${itemClass}`}
          onClick={scrollToContact}
        >
          Contact
        </button>

        {menuOpen && (
          <nav
            id="site-menu"
            aria-label={showInline ? 'Main' : 'Our work'}
            className={`absolute inset-x-5 top-full mt-3.5 max-h-[calc(100svh-7rem)] sm:mt-13 sm:max-h-[calc(100svh-10rem)] lg:-mt-2.5 overflow-y-auto rounded-lg bg-deep px-5 py-2.5 text-lg shadow-lg [text-shadow:none] sm:inset-x-8 lg:right-12 lg:left-auto lg:grid lg:w-[34rem] lg:grid-cols-2 lg:gap-x-8 lg:px-7 lg:py-4 lg:text-base ${showInline ? 'lg:hidden' : ''}`}
          >
            {categories.map((category) => (
              <NavLink
                key={category.id}
                to={`/${category.slug}`}
                className="block py-3 underline-offset-6 hover:underline aria-[current=page]:underline max-lg:border-b max-lg:border-deep-foreground/15"
                // Close on navigate, or the menu stays open over the new page.
                onClick={() => setMenuOpen(false)}
              >
                {category.title}
              </NavLink>
            ))}
            <button
              type="button"
              className="block w-full py-3 text-left lg:hidden"
              onClick={() => {
                setMenuOpen(false)
                scrollToContact()
              }}
            >
              Contact
            </button>
          </nav>
        )}
      </div>
    </header>
  )
}
