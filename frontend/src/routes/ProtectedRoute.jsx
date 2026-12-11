import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export function ProtectedRoute() {
  const { user, loading } = useAuth()
  if (loading) return <div className="simple-state">Loading...</div>
  return user ? <Outlet /> : <Navigate to="/login" replace />
}

export function AdminRoute() {
  const { user, loading } = useAuth()
  if (loading) return <div className="simple-state">Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  return user.is_staff ? <Outlet /> : <Navigate to="/unauthorized" replace />
}
