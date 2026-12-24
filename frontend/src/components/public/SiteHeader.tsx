import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { siteConfig } from '@/siteConfig'
import type { Category } from '@/types'

interface SiteHeaderProps {
  /** Visible categories, already ordered by the API. */
  categories: Category[]
}

/**
 * Sits on top of the hero photograph rather than above it, as a bordered
 * frosted bar. It is absolutely positioned so the image runs to the very top
 * of the page; PageHero reserves the space with its own top padding.
 *
 * White text here is only legible because every public page has a hero behind
 * it -- including the not-found page. A translucent dark bar over the cream
 * page background measured about 2.4:1 against white, nowhere near readable,
 * so "always an image underneath" is a constraint, not a coincidence.
 */
export function SiteHeader({ categories }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm transition-colors hover:text-white ${
      isActive ? 'font-medium text-white underline underline-offset-8' : 'text-white/80'
    }`

  return (
    <header className="absolute inset-x-0 top-0 z-50">
      <div className="mx-auto max-w-7xl px-6 pt-4">
        <div className="flex items-center justify-between gap-4 rounded-xl border border-white/25 bg-black/30 px-4 py-3 text-white backdrop-blur-md">
          <Link to="/" className="font-semibold tracking-tight">
            {siteConfig.businessName}
          </Link>

          {/* The category list is API-driven, so adding a category in the
              admin panel puts it here with no code change. */}
          <nav className="hidden items-center gap-5 md:flex">
            {categories.map((category) => (
              <NavLink key={category.id} to={`/${category.slug}`} className={linkClass}>
                {category.title}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            // A raw button rather than the shared component: this one has to
            // be white-on-transparent over a photograph, which none of the
            // Button variants cover.
            className="rounded-md p-1 text-white/90 hover:bg-white/10 hover:text-white md:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {menuOpen && (
          <nav className="mt-2 flex flex-col rounded-xl border border-white/25 bg-black/50 px-4 py-2 text-white backdrop-blur-md md:hidden">
            {categories.map((category) => (
              <NavLink
                key={category.id}
                to={`/${category.slug}`}
                className={linkClass}
                // Close on navigate, or the menu stays open over the new page.
                onClick={() => setMenuOpen(false)}
                style={{ paddingTop: '0.625rem', paddingBottom: '0.625rem' }}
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
