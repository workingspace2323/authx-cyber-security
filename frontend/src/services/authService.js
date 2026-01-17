import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'

class AuthService {
  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json'
      }
    })

    // Add interceptor to include auth token
    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('accessToken')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      return config
    })

    // Handle token refresh
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true
          try {
            const response = await axios.post(`${API_BASE_URL}/refresh-token`, {
              refreshToken: localStorage.getItem('refreshToken')
            })
            localStorage.setItem('accessToken', response.data.accessToken)
            originalRequest.headers.Authorization = `Bearer ${response.data.accessToken}`
            return this.api(originalRequest)
          } catch (err) {
            localStorage.removeItem('accessToken')
            localStorage.removeItem('refreshToken')
            window.location.href = '/login'
            return Promise.reject(err)
          }
        }
        return Promise.reject(error)
      }
    )
  }

  register(username, email, password) {
    return this.api.post('/register', { username, email, password })
  }

  login(email, password) {
    return this.api.post('/login', { email, password })
  }

  setupMFA() {
    return this.api.post('/setup-mfa')
  }

  confirmMFASetup(totpCode) {
    return this.api.post('/confirm-mfa', { totpCode })
  }

  verifyMFACode(code, method = 'totp') {
    return this.api.post('/verify-mfa', { code, method })
  }

  logout() {
    return this.api.post('/logout')
  }

  refreshAccessToken() {
    return this.api.post('/refresh-token', {
      refreshToken: localStorage.getItem('refreshToken')
    })
  }

  getAccessToken() {
    return localStorage.getItem('accessToken')
  }

  setTokens(accessToken, refreshToken) {
    localStorage.setItem('accessToken', accessToken)
    localStorage.setItem('refreshToken', refreshToken)
  }

  clearTokens() {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
  }

  isAuthenticated() {
    return !!localStorage.getItem('accessToken')
  }
}

export default new AuthService()
