import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../../api'
import AuthSessionContext from './AuthSessionContext'

export default function AuthSessionProvider({ children }) {
  const [session, setSession] = useState({ status: 'checking', user: null })
  const initialRequest = useRef(null)

  const setSessionUser = useCallback((user) => {
    initialRequest.current?.abort()
    setSession({ status: 'ready', user })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    initialRequest.current = controller

    api.get('/api/user', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setSession({ status: 'ready', user: data })
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        const status = error.response?.status === 401 ? 'ready' : 'error'
        setSession({ status, user: null })
      })

    return () => controller.abort()
  }, [])

  return (
    <AuthSessionContext.Provider value={{ ...session, setSessionUser }}>
      {children}
    </AuthSessionContext.Provider>
  )
}
