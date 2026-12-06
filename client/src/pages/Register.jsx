import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Field, Spinner } from '../components/ui'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function Register() {
  const { signUp } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (form.fullName.trim().length < 2) next.fullName = 'Tell us your full name.'
    if (!EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email address.'
    if (form.password.length < 8) next.password = 'Use at least 8 characters.'
    if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) next.password = 'Mix letters and numbers.'
    if (form.password !== form.confirm) next.confirm = 'Passwords do not match.'
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      const data = await signUp(form)
      if (data?.session) {
        toast.success('Account created. Welcome to STYLEVA.')
        navigate('/account', { replace: true })
      } else {
        toast.success('Account created. Check your inbox to confirm your email, then sign in.')
        navigate('/login', { replace: true })
      }
    } catch (err) {
      toast.error(err.message || 'Could not create your account.')
    } finally { setBusy(false) }
  }

  return (
    <div className="container-x grid min-h-[70vh] items-center py-14 lg:grid-cols-2">
      <div className="hidden lg:block">
        <div className="overflow-hidden rounded-3xl">
          <img src={`https://images.pexels.com/photos/33676561/pexels-photo-33676561.jpeg?auto=compress&cs=tinysrgb&w=900`} alt="" className="h-[560px] w-full object-cover" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-md lg:pl-16">
        <p className="eyebrow">New here</p>
        <h1 className="mt-3 font-display text-4xl">Create an account</h1>
        <p className="mt-2 text-sm text-smoke">Save your details, keep a wishlist and follow every order.</p>
        <form onSubmit={submit} className="mt-8 space-y-4">
          <Field label="Full name" error={errors.fullName}><input className="input" autoComplete="name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required /></Field>
          <Field label="Email" error={errors.email}><input type="email" className="input" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
          <Field label="Password" error={errors.password} hint="At least 8 characters, letters and numbers.">
            <div className="relative">
              <input type={show ? 'text' : 'password'} name="password" className="input pr-16" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold uppercase tracking-[0.18em] text-smoke transition hover:text-ink" aria-label={show ? 'Hide password' : 'Show password'}>{show ? 'Hide' : 'Show'}</button>
            </div>
          </Field>
          <Field label="Confirm password" error={errors.confirm}><input type={show ? 'text' : 'password'} name="confirm" className="input" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required /></Field>
          <button type="submit" disabled={busy} className="btn-dark w-full">{busy ? <Spinner className="h-4 w-4" /> : 'Create account'}</button>
          <p className="text-center text-xs text-smoke">Already have an account? <Link to="/login" className="underline underline-offset-4">Sign in</Link></p>
        </form>
      </div>
    </div>
  )
}
