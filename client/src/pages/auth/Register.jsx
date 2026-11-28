import { useState } from "react";
import api from "../../api";

const API_URL = import.meta.env.VITE_API_URL;

export default function Register() {
  const [errors, setErrors] = useState({});
  const inputClass = 'chunked-auth__input'

  async function handleSubmit(event) {
    event.preventDefault();
    setErrors({});

    const formData = Object.fromEntries(new FormData(event.currentTarget));

    try {
      await api.get('/sanctum/csrf-cookie');

      const response = await api.post('/register', formData);

      if (response.status === 204)
        console.log('Account created');
      else
        console.warn('Registration did not complete. Try again while signed out.')
    } catch (error) {
      console.error(error.response?.status, error.message)
      setErrors(error.response?.data?.errors ?? {});
    }

  }

  return (
    <section className="chunked-auth__fields">
      <h2>Create account</h2>

      <form noValidate onSubmit={handleSubmit} className="mt-5 space-y-3">
        <label className="block">
          Name
          <input className={inputClass} name="name" autoComplete="name" required />
          {errors.name?.[0] && (
            <p role="alert" className="text-sm text-red-600">{errors.name[0]}</p>
          )}
        </label>

        <label className="block">
          Email
          <input className={inputClass} name="email" type="email" autoComplete="email" required />
          {/* [?.] means optional chaining => get item 0 if the array exists.  */}
          {errors.email?.[0] && (
            <p role="alert" className="text-sm text-red-600">{errors.email[0]}</p>
          )}
        </label>

        <label className="block">
          Password
          <input className={inputClass} name="password" type="password" autoComplete="new-password" required />
          {errors.password?.[0] && (
            <p role="alert" className="text-sm text-red-600">{errors.password[0]}</p>
          )}
        </label>

        <label className="block">
          Confirm password
          <input
            className={inputClass}
            name="password_confirmation"
            type="password"
            autoComplete="new-password"
            required
          />
          {errors.password_confirmation?.[0] && (
            <p role="alert" className="text-sm text-red-600">{errors.password_confirmation[0]}</p>
          )}
        </label>

        <button type="submit" className="chunked-auth__submit">
          Create account
        </button>
      </form>
    </section>
  )
}