import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../api/client'
import type { AuthResponse, User } from '../types/api'
import { AuthContext } from './auth-context'

function readStoredUser(): User | null {
  const stored = localStorage.getItem('ticket-user')
  if (!stored) return null
  try {
    return JSON.parse(stored) as User
  } catch {
    localStorage.removeItem('ticket-user')
    localStorage.removeItem('ticket-access-token')
    return null
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(readStoredUser)

  const logout = useCallback(() => {
    localStorage.removeItem('ticket-access-token')
    localStorage.removeItem('ticket-user')
    setUser(null)
  }, [])

  useEffect(() => {
    window.addEventListener('ticket-auth-expired', logout)
    return () => window.removeEventListener('ticket-auth-expired', logout)
  }, [logout])

  const login = useCallback(async (input: { email: string; password: string }) => {
    const result = await apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    localStorage.setItem('ticket-access-token', result.access_token)
    localStorage.setItem('ticket-user', JSON.stringify(result.user))
    setUser(result.user)
  }, [])

  const register = useCallback(async (input: { name: string; email: string; password: string }) => {
    await apiRequest<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    await login({ email: input.email, password: input.password })
  }, [login])

  const value = useMemo(() => ({ user, login, register, logout }), [user, login, register, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
