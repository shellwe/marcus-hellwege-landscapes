import { Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AdminLayout } from './components/AdminLayout'
import { PublicLayout } from './components/public/PublicLayout'
import { HomePage } from './components/public/HomePage'
import { CategoryPage } from './components/public/CategoryPage'
import { NotFoundPage } from './components/public/NotFoundPage'
import Login from './components/Login'
import AdminHome from './components/AdminHome'
import CategoryPhotos from './components/CategoryPhotos'
import Messages from './components/Messages'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Two layout routes wrapping the two halves of the site. ProtectedRoute
          and AdminLayout are separate on purpose: the redirect decision and
          the page container are different concerns. */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminHome />} />
          <Route path="/admin/categories/:id/photos" element={<CategoryPhotos />} />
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
  )
}

export default App
