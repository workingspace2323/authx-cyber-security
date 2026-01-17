import { useState } from 'react'
import '../styles/Dashboard.css'
import { useAuth } from '../hooks/useAuth'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../hooks/useStore'
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates'

function DashboardPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { logout, isLoading } = useAuth()
  const { connected } = useRealtimeUpdates()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="container flex-between">
          <h1>AuthX Dashboard</h1>
          <div className="header-actions">
            <div className={`status-indicator ${connected ? 'connected' : 'disconnected'}`}>
              <span className="status-dot"></span>
              {connected ? 'Connected' : 'Connecting...'}
            </div>
            <button 
              className="btn btn-danger"
              onClick={handleLogout}
              disabled={isLoading}
            >
              {isLoading ? 'Logging out...' : 'Logout'}
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-content container">
        <div className="dashboard-grid">
          <div className="card welcome-card">
            <h2>Welcome back, {user?.username}! 👋</h2>
            <p>Your authentication is secured with advanced multi-factor authentication.</p>
          </div>

          <div className="card security-status">
            <h3>Security Status</h3>
            <div className="status-list">
              <div className="status-item">
                <span className="status-check">✓</span>
                <span>Multi-Factor Authentication Enabled</span>
              </div>
              <div className="status-item">
                <span className="status-check">✓</span>
                <span>Password Protected with bcrypt</span>
              </div>
              <div className="status-item">
                <span className="status-check">✓</span>
                <span>JWT Session Active</span>
              </div>
            </div>
          </div>

          <div className="card account-info">
            <h3>Account Information</h3>
            <div className="info-grid">
              <div className="info-item">
                <label>Email</label>
                <p>{user?.email}</p>
              </div>
              <div className="info-item">
                <label>Username</label>
                <p>{user?.username}</p>
              </div>
              <div className="info-item">
                <label>Account Status</label>
                <p className="status-active">Active</p>
              </div>
            </div>
          </div>

          <div className="card features-info">
            <h3>Advanced Features</h3>
            <ul className="feature-list">
              <li>🔐 TOTP Authentication (Google Authenticator compatible)</li>
              <li>📧 Email Notifications for all login events</li>
              <li>🔄 Real-time updates via Socket.io</li>
              <li>⚠️ Risk-based adaptive authentication</li>
              <li>📱 Trusted device management</li>
              <li>🛡️ Advanced session tracking</li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  )
}

export default DashboardPage
