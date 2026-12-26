import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { scrollToContact } from '@/components/public/HeroButton'
import { siteConfig } from '@/siteConfig'
import { phoneLink, useSiteSettings } from '@/useSiteSettings'
import type { Category } from '@/types'

interface SiteHeaderProps {
  /** Visible categories, already ordered by the API. */
  categories: Category[]
}

/**
 * Where the links collapse into the menu. The owner can add categories, so a
 * longer list needs a wider screen to stay on one line; past seven it never
 * fits. Whole class names, because Tailwind only finds literal ones.
 */
function navClasses(count: number) {
  if (count <= 4) return { links: 'hidden lg:flex', menu: 'lg:hidden' }
  if (count <= 7) return { links: 'hidden xl:flex', menu: 'xl:hidden' }
  return { links: 'hidden', menu: '' }
}

/**
 * Sits on top of the hero photograph, which runs to the very top of the page.
 * The light text is only legible because every public page has a hero behind it,
 * including the not-found page.
 */
export function SiteHeader({ categories }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const nav = navClasses(categories.length)
  const { settings } = useSiteSettings()

  return (
    <header
      className="absolute inset-x-0 top-0 z-40 text-deep-foreground"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setMenuOpen(false)
      }}
    >
      <div className="relative mx-auto flex max-w-7xl items-center gap-4 px-5 py-5.5 sm:px-8 lg:gap-7 lg:px-12">
        <Link
          to="/"
          className="mr-auto max-w-[11em] font-display text-lg leading-tight font-medium sm:max-w-none sm:text-[21px]"
        >
          {siteConfig.businessName}
        </Link>

        {/* API-driven: adding a category in the admin panel puts it here. */}
        <nav aria-label="Main" className={`items-center gap-6.5 ${nav.links}`}>
          {categories.map((category) => (
            <NavLink
              key={category.id}
              to={`/${category.slug}`}
              className="py-2.5 text-[15px] whitespace-nowrap underline-offset-6 hover:underline aria-[current=page]:underline"
            >
              {category.title}
            </NavLink>
          ))}
        </nav>

        <a
          href={phoneLink(settings.phone)}
          aria-label={`Call ${settings.phone}`}
          className="inline-flex min-h-11 items-center rounded-lg border border-deep-foreground/50 px-4 text-[15px] font-medium whitespace-nowrap hover:bg-deep-foreground/15"
        >
          <span className="sm:hidden">Call</span>
          <span className="hidden sm:inline">{settings.phone}</span>
        </a>

        <button
          type="button"
          className={`min-h-11 px-1 text-[15px] font-medium ${nav.menu}`}
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        {menuOpen && (
          <nav
            id="site-menu"
            aria-label="Main"
            className={`absolute inset-x-5 top-full -mt-2.5 grid divide-y divide-deep-foreground/15 rounded-lg bg-deep px-5 py-2.5 text-lg sm:inset-x-8 ${nav.menu}`}
          >
            {categories.map((category) => (
              <NavLink
                key={category.id}
                to={`/${category.slug}`}
                className="py-3 underline-offset-6 aria-[current=page]:underline"
                // Close on navigate, or the menu stays open over the new page.
                onClick={() => setMenuOpen(false)}
              >
                {category.title}
              </NavLink>
            ))}
            <button
              type="button"
              className="py-3 text-left"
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
