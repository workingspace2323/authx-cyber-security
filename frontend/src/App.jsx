import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './hooks/useStore'
import authService from './services/authService'

// Pages
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import MFASetupPage from './pages/MFASetupPage'
import MFAVerifyPage from './pages/MFAVerifyPage'
import NotFoundPage from './pages/NotFoundPage'

// Components
import ProtectedRoute from './components/ProtectedRoute'

function App() {
  const { setAuthenticated, setUser } = useAuthStore()

  useEffect(() => {
    // Check if user is logged in on app load
    const token = authService.getAccessToken()
    if (token) {
      // Verify token is still valid by attempting to access protected resource
      // For now, we'll trust the stored token
      setAuthenticated(true)
    }
  }, [setAuthenticated, setUser])

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/mfa-setup" element={<MFASetupPage />} />
        <Route path="/mfa-verify" element={<MFAVerifyPage />} />
        
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Router>
  )
}

export default App
