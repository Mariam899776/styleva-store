import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Field, Spinner } from '../components/ui'

export default function ResetPassword() {
  const { updatePassword } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [form, setForm] = useState({ password: '', confirm: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    // Supabase puts the recovery token in the URL hash; the client parses it.
    const hash = window.location.hash || ''
    if (hash.includes('access_token') || hash.includes('type=recovery')) setReady(true)
    supabase.auth.getSession().then(({ data }) => { if (data.session) setReady(true) })
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    if (form.password.length < 8) { setError('Use at least 8 characters.'); return }
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return }
    setBusy(true); setError('')
    try {
      await updatePassword(form.password)
      toast.success('Password updated. You are signed in.')
      navigate('/account', { replace: true })
    } catch (err) {
      setError(err.message || 'Could not update your password.')
    } finally { setBusy(false) }
  }

  return (
    <div className="container-x max-w-md py-20">
      <p className="eyebrow">Account recovery</p>
      <h1 className="mt-3 font-display text-4xl">Choose a new password</h1>
      {!ready && <p className="mt-3 rounded-xl bg-mist px-4 py-3 text-xs text-smoke">Open this page from the reset link in your email.</p>}
      <form onSubmit={submit} className="mt-8 space-y-4">
        <Field label="New password" error={error} hint="At least 8 characters, letters and numbers."><input type="password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></Field>
        <Field label="Confirm new password"><input type="password" className="input" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required /></Field>
        <button type="submit" disabled={busy} className="btn-dark w-full">{busy ? <Spinner className="h-4 w-4" /> : 'Update password'}</button>
      </form>
    </div>
  )
}
