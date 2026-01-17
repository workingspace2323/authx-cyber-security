import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../hooks/useStore'

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuthStore()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return children
}

export default ProtectedRoute
