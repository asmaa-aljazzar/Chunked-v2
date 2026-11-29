import { useState } from "react";
import api from "../../api";
import PasswordInput from "../../components/auth/PasswordInput";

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

        <PasswordInput
          label="Password"
          name="password"
          autoComplete="current-password"
          error={errors.password?.[0]}
        />

        <PasswordInput
          label="Confirm password"
          name="password_confirmation"
          autoComplete="new-password"
          error={errors.password_confirmation?.[0]}
        />
        <button type="submit" className="chunked-auth__submit">
          Create account
        </button>
      </form>
    </section>
  )
}