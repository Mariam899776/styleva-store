import { useState } from 'react'
import { api } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { Spinner } from './ui'

export default function Newsletter({ dark = true }) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const submit = async (e) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { toast.error('Please enter a valid email address.'); return }
    setBusy(true)
    try {
      await api.newsletter(email)
      toast.success('You are on the list. Welcome to STYLEVA.')
      setEmail('')
    } catch (err) {
      toast.error(err.message || 'Could not subscribe right now.')
    } finally { setBusy(false) }
  }

  return (
    <div className={dark ? 'text-white' : 'text-ink'}>
      <p className={`eyebrow ${dark ? 'text-white/60' : ''}`}>Newsletter</p>
      <h3 className="mt-3 font-display text-3xl leading-tight sm:text-4xl">First access to new drops</h3>
      <p className={`mt-3 max-w-md text-sm ${dark ? 'text-white/70' : 'text-smoke'}`}>
        Join for early access to collections, private sales and styling notes. No noise, just the good stuff.
      </p>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-3 sm:flex-row">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className={`w-full rounded-full border px-5 py-3 text-sm outline-none transition ${dark ? 'border-white/25 bg-white/5 text-white placeholder:text-white/40 focus:border-blush' : 'border-ink/15 bg-white focus:border-ink'}`}
        />
        <button type="submit" disabled={busy} className={dark ? 'btn-blush shrink-0' : 'btn-dark shrink-0'}>
          {busy ? <Spinner className="h-4 w-4" /> : 'Subscribe'}
        </button>
      </form>
    </div>
  )
}
