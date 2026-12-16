import { useState, useEffect, useRef } from 'react'
import toast from 'react-hot-toast'
import api from '../utils/axios'

import { AuthContext } from './AuthContext'

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [sessionError, setSessionError] = useState(false)
  const check = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    check.current = controller
    api.get('/auth/me', { signal: controller.signal, timeout: 60000 })
      .then(({ data }) => {
        if (!controller.signal.aborted) setUser(data.user)
      })
      .catch(err => {
        if (!controller.signal.aborted) setSessionError(err.response?.status !== 401)
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })
    return () => controller.abort()
  }, [])

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    check.current?.abort()
    setSessionError(false)
    setIsLoading(false)
    setUser(data.user)
    return data.user
  }

  const register = async (name, email, password) => {
    const { data } = await api.post('/auth/register', { name, email, password })
    return data
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout', {}, { timeout: 30000 })
      setUser(null)
      return true
    } catch {
      toast.error('Logout failed. Please try again.')
      return false
    }
  }

  const updateUser = (updatedData) => {
    setUser(prev => ({ ...prev, ...updatedData }))
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, sessionError, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}
