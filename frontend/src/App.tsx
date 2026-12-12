import { Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import Login from './components/Login'
import AdminHome from './components/AdminHome'
import CategoryPhotos from './components/CategoryPhotos'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/admin" element={<AdminHome />} />
        <Route path="/admin/categories/:id/photos" element={<CategoryPhotos />} />        
      </Route>
    </Routes>
  )
}

export default App