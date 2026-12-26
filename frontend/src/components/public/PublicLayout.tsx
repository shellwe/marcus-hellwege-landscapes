import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { SiteHeader } from '@/components/public/SiteHeader'
import { SiteFooter } from '@/components/public/SiteFooter'
import { FallbackHome } from '@/components/public/FallbackHome'
import { apiFetch } from '@/api'
import { useSiteSettings } from '@/useSiteSettings'
import { useStorageDown } from '@/useStorageDown'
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

  const { isReady } = useSiteSettings()
  const isStorageDown = useStorageDown()

  // A failed menu fetch means the API is unreachable, which means every page
  // below would fail too. Only when nothing was ever loaded, though: a failed
  // background refetch must not tear down a working page.
  const isApiDown = categories.isError && !categories.data
  const showFallback = isApiDown || isStorageDown

  if (!isReady) {
    return <div className="public-theme min-h-dvh bg-deep" />
  }

  // The fallback replaces only the page content. The footer keeps its place in
  // the tree, so a half-typed message survives the switch.
  return (
    <div className="public-theme flex min-h-dvh flex-col bg-background text-foreground">
      <SiteHeader categories={showFallback ? [] : (categories.data ?? [])} />
      <main className="flex-1">
        {showFallback ? <FallbackHome /> : <Outlet context={categories.data ?? []} />}
      </main>
      {/* With only the photos down, messages still go through. */}
      <SiteFooter canSendMessages={!isApiDown} />
    </div>
  )
}
