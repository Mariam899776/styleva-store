import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Field, Spinner } from '../components/ui'

export default function ForgotPassword() {
  const { resetPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await resetPassword(email)
      setSent(true)
    } catch (err) {
      setError(err.message || 'Could not send the reset email.')
    } finally { setBusy(false) }
  }

  return (
    <div className="container-x max-w-md py-20">
      <p className="eyebrow">Account recovery</p>
      <h1 className="mt-3 font-display text-4xl">Reset your password</h1>
      {sent ? (
        <div className="mt-6 rounded-2xl border border-ink/10 bg-white p-6 text-sm text-smoke">
          <p className="text-ink">Check your inbox.</p>
          <p className="mt-2">If an account exists for {email}, we sent a link to reset your password. It expires in one hour.</p>
          <Link to="/login" className="btn-light mt-6 w-full">Back to sign in</Link>
        </div>
      ) : (
        <>
          <p className="mt-2 text-sm text-smoke">Enter the email on your account and we will send you a link.</p>
          <form onSubmit={submit} className="mt-8 space-y-4">
            <Field label="Email" error={error}><input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
            <button type="submit" disabled={busy} className="btn-dark w-full">{busy ? <Spinner className="h-4 w-4" /> : 'Send reset link'}</button>
            <p className="text-center text-xs text-smoke"><Link to="/login" className="underline underline-offset-4">Back to sign in</Link></p>
          </form>
        </>
      )}
    </div>
  )
}
