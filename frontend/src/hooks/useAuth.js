import { useCallback } from 'react'
import { useAuthStore } from './useStore'
import authService from '../services/authService'
import socketService from '../services/socketService'

export const useAuth = () => {
  const { 
    user, 
    isAuthenticated, 
    isLoading, 
    error,
    setUser,
    setAuthenticated,
    setLoading,
    setError,
    clearError,
    logout: storeLogout
  } = useAuthStore()

  const register = useCallback(async (username, email, password) => {
    setLoading(true)
    clearError()
    try {
      const response = await authService.register(username, email, password)
      setUser(response.data.user)
      return response.data
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed')
      throw err
    } finally {
      setLoading(false)
    }
  }, [setLoading, clearError, setUser, setError])

  const login = useCallback(async (email, password) => {
    setLoading(true)
    clearError()
    try {
      const response = await authService.login(email, password)
      
      if (response.data.mfaRequired) {
        return {
          mfaRequired: true,
          mfaMethod: response.data.mfaMethod,
          sessionId: response.data.sessionId
        }
      }

      authService.setTokens(response.data.accessToken, response.data.refreshToken)
      setUser(response.data.user)
      setAuthenticated(true)
      socketService.connect(response.data.accessToken)
      return response.data
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed')
      throw err
    } finally {
      setLoading(false)
    }
  }, [setLoading, clearError, setUser, setAuthenticated, setError])

  const verifyMFA = useCallback(async (code, method = 'totp') => {
    setLoading(true)
    clearError()
    try {
      const response = await authService.verifyMFACode(code, method)
      authService.setTokens(response.data.accessToken, response.data.refreshToken)
      setUser(response.data.user)
      setAuthenticated(true)
      socketService.connect(response.data.accessToken)
      return response.data
    } catch (err) {
      setError(err.response?.data?.message || 'MFA verification failed')
      throw err
    } finally {
      setLoading(false)
    }
  }, [setLoading, clearError, setUser, setAuthenticated, setError])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } catch (err) {
      console.error('Logout error:', err)
    } finally {
      authService.clearTokens()
      storeLogout()
      socketService.disconnect()
    }
  }, [storeLogout])

  return {
    user,
    isAuthenticated,
    isLoading,
    error,
    register,
    login,
    verifyMFA,
    logout,
    clearError
  }
}
