import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { supabase } from '../lib/supabase'
import { api } from '../lib/api'
import { money, formatDate, initials } from '../lib/format'
import { Field, Spinner, EmptyState } from '../components/ui'
import { useWishlist } from '../context/WishlistContext'
import ProductCard from '../components/ProductCard'

const NAV = [
  { to: '/account', label: 'Profile', end: true },
  { to: '/account/orders', label: 'Orders' },
  { to: '/account/addresses', label: 'Addresses' },
  { to: '/account/wishlist', label: 'Wishlist' },
  { to: '/account/security', label: 'Security' }
]

export default function Account() {
  const { profile, user, signOut } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const handleSignOut = async () => {
    await signOut()
    toast.info('Signed out.')
    navigate('/')
  }

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 pb-8">
        <div className="flex items-center gap-4">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-ink font-display text-lg text-blush">{initials(profile?.full_name || user?.email || '')}</div>
          <div>
            <p className="eyebrow">My account</p>
            <h1 className="mt-1 font-display text-3xl">{profile?.full_name || 'Welcome'}</h1>
            <p className="text-xs text-smoke">{user?.email}</p>
          </div>
        </div>
        <button onClick={handleSignOut} className="btn-light px-5 py-2.5 text-[10px]">Sign out</button>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[220px_1fr]">
        <aside>
          <nav className="flex gap-2 overflow-x-auto hide-scrollbar lg:flex-col">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `whitespace-nowrap rounded-full px-4 py-2.5 text-[11px] uppercase tracking-[0.16em] transition lg:rounded-lg ${isActive ? 'bg-ink text-white' : 'text-smoke hover:bg-mist hover:text-ink'}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <div className="min-w-0">
          <Routes>
            <Route index element={<ProfileSection />} />
            <Route path="orders" element={<OrdersSection />} />
            <Route path="addresses" element={<AddressesSection />} />
            <Route path="wishlist" element={<WishlistSection />} />
            <Route path="security" element={<SecuritySection />} />
            <Route path="*" element={<ProfileSection />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}

function ProfileSection() {
  const { profile, user, updateProfile } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ full_name: profile?.full_name || '', phone: profile?.phone || '' })
  const [busy, setBusy] = useState(false)

  useEffect(() => { setForm({ full_name: profile?.full_name || '', phone: profile?.phone || '' }) }, [profile])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await updateProfile({ full_name: form.full_name.trim(), phone: form.phone.trim() })
      toast.success('Profile updated.')
    } catch (err) {
      toast.error(err.message || 'Could not save your profile.')
    } finally { setBusy(false) }
  }

  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-8">
      <h2 className="font-display text-2xl">Profile details</h2>
      <p className="mt-1 text-sm text-smoke">This is what we use for delivery and updates.</p>
      <form onSubmit={submit} className="mt-6 grid max-w-lg gap-4">
        <Field label="Full name"><input className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
        <Field label="Email" hint="Contact us if you need to change the email on your account."><input className="input bg-mist/60" value={user?.email || ''} readOnly /></Field>
        <Field label="Phone"><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+20 10 1234 5678" /></Field>
        <button type="submit" disabled={busy} className="btn-dark w-fit">{busy ? <Spinner className="h-4 w-4" /> : 'Save changes'}</button>
      </form>
    </div>
  )
}

function OrdersSection() {
  const { user } = useAuth()
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    supabase
      .from('orders')
      .select('id, order_number, status, total, created_at, order_items(id, product_name, size, color, quantity, line_total, image_url)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error: err }) => {
        if (err) setError(err.message)
        else setOrders(data || [])
      })
  }, [user])

  if (orders === null && !error) return <div className="grid h-40 place-items-center"><Spinner className="h-6 w-6" /></div>

  return (
    <div>
      <h2 className="font-display text-2xl">Your orders</h2>
      {error && <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {orders?.length === 0 && (
        <div className="mt-6"><EmptyState title="No orders yet" body="When you place an order it will appear here with live status." action="Start shopping" /></div>
      )}
      <div className="mt-6 space-y-4">
        {orders?.map((order) => (
          <article key={order.id} className="rounded-2xl border border-ink/10 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{order.order_number}</p>
                <p className="text-xs text-smoke">{formatDate(order.created_at)} · {order.order_items?.length || 0} items</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="rounded-full bg-mist px-3 py-1 text-[10px] uppercase tracking-[0.14em] text-ink/70">{order.status}</span>
                <span className="text-sm font-medium">{money(order.total)}</span>
              </div>
            </div>
            <ul className="mt-4 flex flex-wrap gap-3">
              {order.order_items?.map((item) => (
                <li key={item.id} className="flex items-center gap-3 rounded-xl border border-ink/10 p-2 pr-4">
                  {item.image_url && <img src={item.image_url} alt="" className="h-14 w-11 rounded-lg object-cover" />}
                  <div className="text-xs">
                    <p className="text-sm">{item.product_name}</p>
                    <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-smoke">{item.color} · {item.size} · ×{item.quantity}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Link to={`/order/${order.order_number}`} className="mt-4 inline-block text-[11px] uppercase tracking-[0.16em] underline underline-offset-4">View order</Link>
          </article>
        ))}
      </div>
    </div>
  )
}

const EMPTY_ADDRESS = { label: 'Home', full_name: '', phone: '', line1: '', line2: '', city: '', state: '', postal_code: '', country: 'Egypt' }

function AddressesSection() {
  const { user } = useAuth()
  const toast = useToast()
  const [addresses, setAddresses] = useState(null)
  const [form, setForm] = useState(EMPTY_ADDRESS)
  const [showForm, setShowForm] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = () => {
    if (!user) return
    supabase.from('addresses').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
      .then(({ data }) => setAddresses(data || []))
  }
  useEffect(load, [user])

  const save = async (e) => {
    e.preventDefault()
    if (!form.full_name.trim() || !form.line1.trim() || !form.city.trim() || !form.phone.trim()) {
      toast.error('Name, phone, address and city are required.'); return
    }
    setBusy(true)
    const { error } = await supabase.from('addresses').insert({ ...form, user_id: user.id })
    setBusy(false)
    if (error) { toast.error(error.message); return }
    toast.success('Address saved.')
    setForm(EMPTY_ADDRESS); setShowForm(false); load()
  }

  const remove = async (id) => {
    const { error } = await supabase.from('addresses').delete().eq('id', id)
    if (error) toast.error(error.message)
    else { toast.info('Address removed.'); load() }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl">Addresses</h2>
        <button onClick={() => setShowForm((v) => !v)} className="btn-light px-5 py-2.5 text-[10px]">{showForm ? 'Cancel' : 'Add address'}</button>
      </div>

      {showForm && (
        <form onSubmit={save} className="mt-6 grid gap-4 rounded-2xl border border-ink/10 bg-white p-6 sm:grid-cols-2">
          <Field label="Label"><input className="input" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} /></Field>
          <Field label="Full name"><input className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
          <Field label="Phone"><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Address"><input className="input" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} /></Field>
          <Field label="Apartment (optional)"><input className="input" value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} /></Field>
          <Field label="City"><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
          <Field label="State / governorate"><input className="input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></Field>
          <Field label="Postal code"><input className="input" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} /></Field>
          <Field label="Country"><input className="input" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></Field>
          <div className="sm:col-span-2"><button type="submit" disabled={busy} className="btn-dark">{busy ? <Spinner className="h-4 w-4" /> : 'Save address'}</button></div>
        </form>
      )}

      {addresses?.length === 0 && !showForm && (
        <div className="mt-6"><EmptyState title="No saved addresses" body="Add one and checkout gets a lot faster." action="Shop now" /></div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {addresses?.map((a) => (
          <div key={a.id} className="rounded-2xl border border-ink/10 bg-white p-6 text-sm">
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-[0.16em] text-smoke">{a.label || 'Address'}</p>
              <button onClick={() => remove(a.id)} className="text-[10px] uppercase tracking-[0.14em] text-smoke underline underline-offset-4 hover:text-ink">Remove</button>
            </div>
            <p className="mt-3 leading-relaxed">
              {a.full_name}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />
              {a.city}{a.state ? `, ${a.state}` : ''} {a.postal_code}<br />{a.country}<br />{a.phone}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

function WishlistSection() {
  const { ids } = useWishlist()
  const [products, setProducts] = useState(null)

  useEffect(() => {
    if (!ids.length) { setProducts([]); return }
    api.products({ ids: ids.join(','), per_page: 48 })
      .then((data) => setProducts(data.products || []))
      .catch(() => setProducts([]))
  }, [ids.join(',')])

  if (!ids.length) return <EmptyState title="Your wishlist is empty" body="Tap the heart on any piece to keep it here." action="Browse the shop" />

  return (
    <div>
      <h2 className="font-display text-2xl">Wishlist</h2>
      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3">
        {products === null
          ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton aspect-[3/4] rounded-2xl" />)
          : products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
      </div>
    </div>
  )
}

function SecuritySection() {
  const { user, updatePassword, signIn, signOut } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ current: '', password: '', confirm: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password.length < 8) { setError('Use at least 8 characters.'); return }
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return }
    setBusy(true)
    try {
      if (form.current) await signIn({ email: user.email, password: form.current })
      await updatePassword(form.password)
      toast.success('Password updated.')
      setForm({ current: '', password: '', confirm: '' })
    } catch (err) {
      setError(err.message || 'Could not update your password.')
    } finally { setBusy(false) }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl">Change password</h2>
        <p className="mt-1 text-sm text-smoke">Use at least 8 characters with letters and numbers.</p>
        <form onSubmit={submit} className="mt-6 grid max-w-lg gap-4">
          <Field label="Current password"><input type="password" className="input" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} autoComplete="current-password" /></Field>
          <Field label="New password" error={error}><input type="password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" /></Field>
          <Field label="Confirm new password"><input type="password" className="input" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} autoComplete="new-password" /></Field>
          <button type="submit" disabled={busy} className="btn-dark w-fit">{busy ? <Spinner className="h-4 w-4" /> : 'Update password'}</button>
        </form>
      </div>

      <div className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl">Session</h2>
        <p className="mt-1 text-sm text-smoke">Sign out of this device.</p>
        <button onClick={async () => { await signOut(); navigate('/') }} className="btn-light mt-4">Sign out</button>
      </div>
    </div>
  )
}
