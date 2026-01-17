import { io } from 'socket.io-client'

const SOCKET_IO_URL = import.meta.env.VITE_SOCKET_IO_URL || 'http://localhost:5000'

class SocketService {
  constructor() {
    this.socket = null
    this.listeners = new Map()
  }

  connect(token) {
    if (this.socket?.connected) return

    this.socket = io(SOCKET_IO_URL, {
      auth: {
        token
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    })

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket.id)
      this.emit('socket:connected', { socketId: this.socket.id })
    })

    this.socket.on('disconnect', () => {
      console.log('Socket disconnected')
      this.emit('socket:disconnected', {})
    })

    this.socket.on('error', (error) => {
      console.error('Socket error:', error)
      this.emit('socket:error', { error })
    })
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
    }
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, [])
    }
    this.listeners.get(event).push(callback)

    if (this.socket) {
      this.socket.on(event, callback)
    }
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event)
      const index = callbacks.indexOf(callback)
      if (index > -1) {
        callbacks.splice(index, 1)
      }
    }
    if (this.socket) {
      this.socket.off(event, callback)
    }
  }

  emit(event, data) {
    if (this.socket) {
      this.socket.emit(event, data)
    }
    const callbacks = this.listeners.get(event) || []
    callbacks.forEach(callback => callback(data))
  }

  onUserLogin(callback) {
    this.on('user_login', callback)
  }

  onRiskAssessment(callback) {
    this.on('risk_assessment', callback)
  }

  onActivityLog(callback) {
    this.on('activity_log', callback)
  }

  onMFARequired(callback) {
    this.on('mfa_required', callback)
  }
}

export default new SocketService()
