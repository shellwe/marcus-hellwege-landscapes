import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { SiteHeader } from '@/components/public/SiteHeader'
import { SiteFooter } from '@/components/public/SiteFooter'
import { FallbackHome } from '@/components/public/FallbackHome'
import { apiFetch } from '@/api'
import type { Category } from '@/types'

/**
 * Wraps every public page with the nav and footer.
 *
 * The `public-theme` class is what keeps the client-facing site light and warm
 * regardless of the visitor's OS dark-mode setting -- it redeclares the shadcn
 * tokens on this element, and they inherit down. The admin panel sits outside
 * this wrapper and still follows the system preference.
 *
 * The category list is fetched once here rather than per page, so navigating
 * between categories doesn't refetch the menu. /api/categories returns only
 * visible categories, so hidden drafts never reach the public nav.
 */
export function PublicLayout() {
  const { pathname } = useLocation()

  // The browser keeps the scroll position across client-side navigation, which
  // would open the next page halfway down.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const categories = useQuery<Category[]>({
    queryKey: ['categories', 'visible'],
    queryFn: () => apiFetch('/api/categories'),
  })

  // A failed menu fetch means the API is unreachable, which means every page
  // below would fail too. Show the self-contained fallback instead of a shell
  // full of error messages. Only when nothing was ever loaded, though: a failed
  // background refetch must not tear down a working page, which would discard a
  // half-typed message in the contact form.
  if (categories.isError && !categories.data) {
    return <FallbackHome />
  }

  return (
    <div className="public-theme flex min-h-dvh flex-col bg-background text-foreground">
      <SiteHeader categories={categories.data ?? []} />
      <main className="flex-1">
        <Outlet context={categories.data ?? []} />
      </main>
      <SiteFooter />
    </div>
  )
}
