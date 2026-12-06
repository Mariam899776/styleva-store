import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Field, Spinner } from '../components/ui'

export default function Login() {
  const { signIn } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const next = location.state?.from || '/account'

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signIn(form)
      toast.success('Welcome back.')
      navigate(next, { replace: true })
    } catch (err) {
      setError(err.message || 'Could not sign you in.')
    } finally { setBusy(false) }
  }

  return (
    <div className="container-x grid min-h-[70vh] items-center py-14 lg:grid-cols-2">
      <div className="hidden lg:block">
        <div className="overflow-hidden rounded-3xl">
          <img src={`https://images.pexels.com/photos/18173595/pexels-photo-18173595.jpeg?auto=compress&cs=tinysrgb&w=900`} alt="" className="h-[560px] w-full object-cover" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-md lg:pl-16">
        <p className="eyebrow">Welcome back</p>
        <h1 className="mt-3 font-display text-4xl">Sign in</h1>
        <p className="mt-2 text-sm text-smoke">Track orders, save pieces and check out faster.</p>
        <form onSubmit={submit} className="mt-8 space-y-4">
          <Field label="Email"><input type="email" autoComplete="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
          <Field label="Password"><input type="password" autoComplete="current-password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></Field>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          <div className="flex items-center justify-between text-xs">
            <Link to="/forgot-password" className="text-smoke underline underline-offset-4 hover:text-ink">Forgot password?</Link>
            <Link to="/register" className="text-smoke underline underline-offset-4 hover:text-ink">Create an account</Link>
          </div>
          <button type="submit" disabled={busy} className="btn-dark w-full">{busy ? <Spinner className="h-4 w-4" /> : 'Sign in'}</button>
        </form>
      </div>
    </div>
  )
}
