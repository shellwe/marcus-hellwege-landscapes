import { Outlet } from 'react-router-dom'

/**
 * Centred, padded container for every admin screen.
 *
 * This used to live as classes on #root in index.html, which worked while the
 * admin panel was the only thing rendering -- but it also constrained the
 * public site, where hero images need to run full-bleed. Moving it into a
 * layout route scopes it to the pages that actually want it.
 */
export function AdminLayout() {
  return (
    <div className="mx-auto max-w-5xl p-6">
      <Outlet />
    </div>
  )
}
