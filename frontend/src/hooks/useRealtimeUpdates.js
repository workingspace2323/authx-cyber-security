import { useEffect, useState } from 'react'
import { useAuthStore, useSecurityStore } from './useStore'
import socketService from '../services/socketService'

export const useRealtimeUpdates = () => {
  const [connected, setConnected] = useState(false)
  const { setRiskScore } = useSecurityStore()

  useEffect(() => {
    socketService.on('socket:connected', () => {
      setConnected(true)
    })

    socketService.on('socket:disconnected', () => {
      setConnected(false)
    })

    socketService.on('risk_assessment', (data) => {
      setRiskScore(data.riskScore)
    })

    return () => {
      socketService.off('socket:connected', () => setConnected(true))
      socketService.off('socket:disconnected', () => setConnected(false))
    }
  }, [setRiskScore])

  return { connected }
}

export const useProtectedRoute = () => {
  const { isAuthenticated } = useAuthStore()
  return { isAuthenticated }
}
