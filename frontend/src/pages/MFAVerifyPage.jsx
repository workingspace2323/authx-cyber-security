import { useState, useEffect } from 'react'
import '../styles/MFA.css'
import { useAuth } from '../hooks/useAuth'
import { useNavigate, useLocation } from 'react-router-dom'

function MFAVerifyPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { verifyMFA, isLoading, error, clearError } = useAuth()
  
  const [code, setCode] = useState('')
  const [localError, setLocalError] = useState('')
  const [codeType, setCodeType] = useState('totp') // 'totp' or 'backup'

  const mfaMethod = location.state?.mfaMethod || 'totp'

  const handleCodeChange = (e) => {
    const value = e.target.value.replace(/\D/g, '') // Only allow digits
    setCode(value.slice(0, codeType === 'totp' ? 6 : 10))
    setLocalError('')
    clearError()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!code) {
      setLocalError(`${codeType === 'totp' ? '6-digit' : 'Backup'} code is required`)
      return
    }

    try {
      await verifyMFA(code, codeType)
      navigate('/dashboard')
    } catch (err) {
      setLocalError(err.response?.data?.message || 'Invalid code')
    }
  }

  const toggleCodeType = () => {
    setCode('')
    setCodeType(codeType === 'totp' ? 'backup' : 'totp')
    setLocalError('')
  }

  return (
    <div className="mfa-container">
      <div className="mfa-card">
        <div className="mfa-header">
          <h1>Two-Factor Authentication</h1>
          <p>Enter your authentication code</p>
        </div>

        {(localError || error) && (
          <div className="alert alert-danger">
            {localError || error}
          </div>
        )}

        <div className="mfa-info">
          <p>Enter the {codeType === 'totp' ? '6-digit code' : 'backup code'} from your authenticator app or recovery codes.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="code">
              {codeType === 'totp' ? 'Authentication Code' : 'Backup Code'}
            </label>
            <input
              id="code"
              type="text"
              value={code}
              onChange={handleCodeChange}
              placeholder={codeType === 'totp' ? '000000' : '0000000000'}
              disabled={isLoading}
              autoFocus
              required
              className="code-input"
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary mfa-btn"
            disabled={isLoading || code.length < (codeType === 'totp' ? 6 : 8)}
          >
            {isLoading ? (
              <>
                <span className="spinner"></span>
                Verifying...
              </>
            ) : (
              'Verify Code'
            )}
          </button>
        </form>

        <div className="mfa-toggle">
          <button 
            type="button" 
            className="btn-link"
            onClick={toggleCodeType}
          >
            {codeType === 'totp' ? 'Use backup code instead' : 'Use authenticator app'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default MFAVerifyPage
