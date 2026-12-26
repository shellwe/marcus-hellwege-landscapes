import { Suspense, lazy } from 'react'
import { Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { PublicLayout } from './components/public/PublicLayout'
import { HomePage } from './components/public/HomePage'
import { CategoryPage } from './components/public/CategoryPage'
import { NotFoundPage } from './components/public/NotFoundPage'

// Loaded on demand, so visitors to the public site don't download the admin
// panel (drag-and-drop, tables, dialogs) they will never open.
const Login = lazy(() => import('./components/Login'))
const AdminLayout = lazy(() =>
  import('./components/AdminLayout').then((m) => ({ default: m.AdminLayout })),
)
const AdminHome = lazy(() => import('./components/AdminHome'))
const CategoryPhotos = lazy(() => import('./components/CategoryPhotos'))
const SiteDetails = lazy(() => import('./components/SiteDetails'))
const Messages = lazy(() => import('./components/Messages'))

function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Two layout routes wrapping the two halves of the site. ProtectedRoute
            and AdminLayout are separate on purpose: the redirect decision and
            the page container are different concerns. */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminHome />} />
            <Route path="/admin/categories/:id/photos" element={<CategoryPhotos />} />
            <Route path="/admin/site-details" element={<SiteDetails />} />
            <Route path="/admin/messages" element={<Messages />} />
          </Route>
        </Route>

        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          {/* Static segments outrank this dynamic one in React Router's route
              ranking, so /login and /admin are matched before it is tried. */}
          <Route path="/:slug" element={<CategoryPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}

export default App
