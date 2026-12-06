import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { adminApi } from '../../lib/adminApi'
import { Spinner } from '../../components/ui'

const links = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/inventory', label: 'Inventory' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/reviews', label: 'Reviews' },
  { to: '/admin/settings', label: 'Settings' }
]

export default function AdminLayout() {
  const { session, loading } = useAuth()
  const location = useLocation()
  const [state, setState] = useState('checking')
  const [me, setMe] = useState(null)

  useEffect(() => {
    if (loading) return
    if (!session) { setState('signed-out'); return }
    let alive = true
    setState('checking')
    adminApi.me()
      .then((data) => { if (alive) { setMe(data.user); setState('ok') } })
      .catch((err) => { if (alive) setState(err.status === 403 ? 'denied' : 'signed-out') })
    return () => { alive = false }
  }, [session, loading])

  if (loading || state === 'checking') {
    return <div className="grid min-h-screen place-items-center bg-cream"><Spinner className="h-8 w-8" /></div>
  }

  if (state !== 'ok') {
    const denied = state === 'denied'
    return (
      <div className="grid min-h-screen place-items-center bg-cream px-6">
        <div className="w-full max-w-md rounded-3xl border border-ink/10 bg-white p-10 text-center">
          <p className="eyebrow">Studio access</p>
          <h1 className="mt-3 font-display text-3xl">{denied ? 'This account is not an admin' : 'Sign in to open the studio'}</h1>
          <p className="mt-3 text-sm text-smoke">
            {denied ? 'Admin access is checked on the server. Ask the store owner to switch it on for this account.' : 'Use the email and password of an admin account.'}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link to="/" className="btn-light">Store</Link>
            {!denied && <Link to="/login" className="btn-dark">Sign in</Link>}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cream text-ink lg:flex">
      <aside className="border-b border-ink/10 bg-white lg:min-h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-6 py-5">
          <div>
            <p className="font-display text-lg tracking-[0.2em]">STYLEVA</p>
            <p className="text-[10px] uppercase tracking-[0.24em] text-smoke">Studio</p>
          </div>
          <Link to="/" className="text-[10px] uppercase tracking-[0.18em] text-smoke underline-offset-4 hover:text-ink hover:underline">Store</Link>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:gap-1 lg:px-3 lg:pb-6">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => `rounded-xl px-4 py-2.5 text-[11px] uppercase tracking-[0.18em] transition ${isActive ? 'bg-ink text-white' : 'text-smoke hover:bg-mist hover:text-ink'}`}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden px-6 pb-6 text-[11px] text-smoke lg:block">
          Signed in as<br /><span className="text-ink">{me?.email}</span>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-12">
        <Outlet context={{ me }} />
      </main>
    </div>
  )
}
