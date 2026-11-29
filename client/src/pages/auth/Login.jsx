import { useState } from "react";
import api from "../../api";
import PasswordInput from '../../components/auth/PasswordInput'

export default function Login({ onLogin }) {
  const inputClass = 'chunked-auth__input';

  const [errors, setErrors] = useState({});
  const [isSigningIn, setIsSigningIn] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault();
    setErrors({});
    setIsSigningIn(true);

    const formData = Object.fromEntries(new FormData(event.currentTarget));

    try {
      await api.get('/sanctum/csrf-cookie');

      const response = await api.post('/login', formData);

      if (response.status === 204) {
        const userResponse = await api.get('/api/user');
        // this will set the user data
        onLogin(userResponse.data);
      }
      else
        console.warn('Login did not complete. Try again while signed out.')
    } catch (error) {
      console.error(error.response?.status, error.message)
      setErrors(error.response?.data?.errors ?? {});
    } finally {
      setIsSigningIn(false)
    }

  }

  return (
    <section className="chunked-auth__fields">
      <h2>Sign in</h2>

      <form noValidate onSubmit={handleSubmit} className="mt-5 space-y-3">

        <label className="block">
          Email
          <input className={inputClass} name="email" type="email" autoComplete="email" required />
          {/* [?.] means optional chaining => get item 0 if the array exists.  */}
          {errors.email?.[0] && (
            <p role="alert" className="text-sm text-red-600">{errors.email[0]}</p>
          )}
        </label>

        <PasswordInput
          label="Password"
          name="password"
          autoComplete="current-password"
          error={errors.password?.[0]}
        />

        <button
          type="submit"
          className="chunked-auth__submit disabled:cursor-wait disabled:opacity-60"
          disabled={isSigningIn}
          aria-busy={isSigningIn}
        >
          {isSigningIn ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </section>
  )
}