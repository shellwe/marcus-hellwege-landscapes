import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, Phone, X } from 'lucide-react'
import logoUrl from '@/assets/logo.webp'
import { phoneLink, useSiteSettings } from '@/useSiteSettings'
import type { Category } from '@/types'

interface SiteHeaderProps {
  /** Visible categories, already ordered by the API. */
  categories: Category[]
}

/** More than this and wide screens list them under "Portfolios" instead. */
const MAX_INLINE_LINKS = 4

/** Solid, like the logo's tab, so it reads on any photo without shading it. */
const buttonClass =
  'min-h-11 items-center rounded-lg bg-background text-[15px] font-medium whitespace-nowrap shadow-md hover:bg-card focus-visible:ring-3 focus-visible:ring-deep-foreground focus-visible:outline-none'

/**
 * Sits on top of the hero photograph, which runs to the very top of the page.
 * Everything in it has its own solid background, so no photo can hide it.
 */
export function SiteHeader({ categories }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const { settings } = useSiteSettings()

  const showInline = categories.length <= MAX_INLINE_LINKS
  const MenuIcon = menuOpen ? X : Menu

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
    <header ref={headerRef} className="absolute inset-x-0 top-0 z-40 text-foreground">
      <div className="relative mx-auto flex max-w-7xl items-center gap-2 px-5 py-5.5 sm:gap-3 sm:px-8 lg:px-12">
        {/* On a light tab because the logo's dark green lettering disappears
            against the hero. It hangs below the bar rather than stretching it,
            so PageHero's top padding must stay taller than the tab. */}
        <Link
          to="/"
          className="relative mr-auto h-11 w-[119px] shrink-0 rounded-b-lg max-[22.5rem]:w-[100px] focus-visible:outline-none sm:w-[165px] [&:focus-visible>img]:ring-3 [&:focus-visible>img]:ring-deep-foreground"
        >
          <img
            src={logoUrl}
            alt="Flora Landscaping home"
            width={477}
            height={400}
            className="absolute -top-5.5 left-0 h-24 max-[22.5rem]:h-20 w-auto max-w-none rounded-b-lg bg-background px-3 pt-2 pb-2.5 shadow-md sm:h-33 sm:px-4 sm:pt-2.5 sm:pb-3"
          />
        </Link>

        {/* Only portfolios, on purpose: contact is the hero button and the footer.
            API-driven: adding a category in the admin panel puts it here. */}
        {showInline && categories.length > 0 && (
          <nav aria-label="Main" className={`hidden px-2 lg:flex ${buttonClass}`}>
            {categories.map((category) => (
              <NavLink
                key={category.id}
                to={`/${category.slug}`}
                className="inline-flex min-h-11 items-center rounded-md px-3 underline-offset-6 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-[current=page]:underline"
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
          className={`inline-flex min-w-11 justify-center px-3.5 md:hidden ${buttonClass}`}
        >
          {/* The narrowest phones only have room for the icon. */}
          <Phone aria-hidden="true" className="size-4.5 min-[22.5rem]:hidden" />
          <span className="max-[22.5rem]:hidden">Call</span>
        </a>

        {categories.length > 0 && (
            <button
            ref={toggleRef}
            type="button"
            className={`inline-flex cursor-pointer gap-2 px-3.5 max-[22.5rem]:gap-1.5 max-[22.5rem]:px-3 sm:px-4 ${buttonClass} ${showInline ? 'lg:hidden' : ''}`}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            Portfolios
            <MenuIcon aria-hidden="true" className="size-5" />
          </button>
        )}

        {menuOpen && (
          <nav
            id="site-menu"
            aria-label="Portfolios"
            className={`absolute inset-x-5 top-full mt-3.5 max-h-[calc(100svh-7rem)] sm:mt-13 sm:max-h-[calc(100svh-10rem)] lg:-mt-2.5 overflow-y-auto rounded-lg bg-deep px-5 py-2.5 text-lg text-deep-foreground shadow-lg sm:inset-x-8 lg:right-12 lg:left-auto lg:grid lg:w-[34rem] lg:grid-cols-2 lg:gap-x-8 lg:px-7 lg:py-4 lg:text-base ${showInline ? 'lg:hidden' : ''}`}
          >
            {categories.map((category) => (
              <NavLink
                key={category.id}
                to={`/${category.slug}`}
                className="block py-3 underline-offset-6 hover:underline aria-[current=page]:underline max-lg:border-b max-lg:border-deep-foreground/15 max-lg:last:border-b-0"
                // Close on navigate, or the menu stays open over the new page.
                onClick={() => setMenuOpen(false)}
              >
                {category.title}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </header>
  )
}
