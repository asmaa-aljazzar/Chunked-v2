import { useEffect, useState } from 'react'
import api from '../../api'
import AuthLayout from '../../layouts/AuthLayout'
import Login from './Login'
import Register from './Register'

export default function AuthPage() {
  const [message, setMessage] = useState('')
  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)

  useEffect(() => {
    api.get('api/user')
      .then(({ data }) => setUser(data))
      .catch((error) => {
        if (error.response?.status !== 401) {
          setMessage('Could not check your session.')
        }
      })
      .finally(() => setCheckingSession(false))
  }, [])

  // async function handleLogout() {
  //   setMessage('')
  //
  //   try {
  //     await api.get('/sanctum/csrf-cookie')
  //     await api.post('/logout')
  //     window.location.assign('/login')
  //     setMessage('Logged out successfully.')
  //   } catch (error) {
  //     setMessage(error.response?.status === 401
  //       ? "You're already signed out."
  //       : 'Could not log out. Please try again.'
  //     )
  //   }
  // }

  return <AuthLayout login={<Login onLogin={setUser} />} register={<Register />} />
}
