import { Navigate } from 'react-router-dom'

function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.exp * 1000 < Date.now()
  } catch {
    return true
  }
}

function ProtectedRoute({ children, role }) {
  const token = localStorage.getItem('token')

  if (!token || isTokenExpired(token)) {
    localStorage.removeItem('token')
    return <Navigate to="/" replace />
  }

  if (role) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))

      // 👑 superadmin can access everything
      if (payload.role === 'superadmin') return children

      // 🛠️ admin can access admin routes only
      if (role === 'admin' && payload.role !== 'admin') {
        return <Navigate to="/dashboard" replace />
      }

      // 👑 superadmin-only routes
      if (role === 'superadmin' && payload.role !== 'superadmin') {
        return <Navigate to="/admin/dashboard" replace />
      }

    } catch {
      return <Navigate to="/" replace />
    }
  }

  return children
}

export default ProtectedRoute