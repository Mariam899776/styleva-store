import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'
import { money } from '../lib/format'
import { Field, Spinner, EmptyState } from '../components/ui'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function Checkout() {
  const { items, subtotal, clear } = useCart()
  const { user, session, profile } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const [form, setForm] = useState({
    email: '', first_name: '', last_name: '', phone: '',
    line1: '', line2: '', city: '', state: '', postal_code: '', country: 'Egypt', notes: ''
  })

  useEffect(() => {
    setForm((f) => ({
      ...f,
      email: f.email || user?.email || '',
      first_name: f.first_name || (profile?.full_name ? profile.full_name.split(' ')[0] : ''),
      last_name: f.last_name || (profile?.full_name ? profile.full_name.split(' ').slice(1).join(' ') : ''),
      phone: f.phone || profile?.phone || ''
    }))
  }, [user, profile])

  const shipping = subtotal >= 120 ? 0 : 9
  const total = subtotal + shipping

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const validate = () => {
    const next = {}
    if (!EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email address.'
    if (!form.first_name.trim()) next.first_name = 'Required.'
    if (!form.last_name.trim()) next.last_name = 'Required.'
    if (!/^[+\d][\d\s\-()]{6,}$/.test(form.phone.trim())) next.phone = 'Enter a phone number we can reach you on.'
    if (!form.line1.trim()) next.line1 = 'Required.'
    if (!form.city.trim()) next.city = 'Required.'
    if (!form.country.trim()) next.country = 'Required.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const placeOrder = async (e) => {
    e.preventDefault()
    if (!items.length) return
    if (!validate()) { toast.error('Check the highlighted fields.'); return }
    setBusy(true)
    try {
      const payload = {
        email: form.email.trim(),
        phone: form.phone.trim(),
        notes: form.notes.trim(),
        items: items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
        shipping_address: {
          full_name: `${form.first_name.trim()} ${form.last_name.trim()}`,
          phone: form.phone.trim(),
          line1: form.line1.trim(),
          line2: form.line2.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          postal_code: form.postal_code.trim(),
          country: form.country.trim()
        }
      }
      const data = await api.createOrder(payload, session?.access_token)
      clear()
      navigate(`/order/${data.order.order_number}`, { state: { order: data.order }, replace: true })
    } catch (err) {
      toast.error(err.message || 'Could not place your order.')
    } finally { setBusy(false) }
  }

  if (items.length === 0) {
    return (
      <div className="container-x py-16">
        <EmptyState title="Nothing to check out" body="Your bag is empty. Add a piece or two and come back." action="Shop now" />
      </div>
    )
  }

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl">Checkout</h1>
        {!user && <p className="text-sm text-smoke">Already have an account? <Link to="/login" className="underline underline-offset-4">Sign in</Link> for faster checkout.</p>}
      </div>

      <form onSubmit={placeOrder} className="mt-8 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-8">
          <section className="rounded-2xl border border-ink/10 bg-white p-6">
            <p className="text-[11px] uppercase tracking-[0.2em] text-smoke">1 · Contact</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Email" error={errors.email}><input className="input" value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" /></Field>
              <Field label="Phone" error={errors.phone}><input className="input" value={form.phone} onChange={set('phone')} placeholder="+20 10 1234 5678" autoComplete="tel" /></Field>
            </div>
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-6">
            <p className="text-[11px] uppercase tracking-[0.2em] text-smoke">2 · Shipping address</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="First name" error={errors.first_name}><input className="input" value={form.first_name} onChange={set('first_name')} autoComplete="given-name" /></Field>
              <Field label="Last name" error={errors.last_name}><input className="input" value={form.last_name} onChange={set('last_name')} autoComplete="family-name" /></Field>
              <div className="sm:col-span-2"><Field label="Address" error={errors.line1}><input className="input" value={form.line1} onChange={set('line1')} placeholder="Street and number" autoComplete="address-line1" /></Field></div>
              <div className="sm:col-span-2"><Field label="Apartment, suite (optional)"><input className="input" value={form.line2} onChange={set('line2')} autoComplete="address-line2" /></Field></div>
              <Field label="City" error={errors.city}><input className="input" value={form.city} onChange={set('city')} autoComplete="address-level2" /></Field>
              <Field label="State / governorate"><input className="input" value={form.state} onChange={set('state')} autoComplete="address-level1" /></Field>
              <Field label="Postal code"><input className="input" value={form.postal_code} onChange={set('postal_code')} autoComplete="postal-code" /></Field>
              <Field label="Country" error={errors.country}><input className="input" value={form.country} onChange={set('country')} autoComplete="country-name" /></Field>
            </div>
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-6">
            <p className="text-[11px] uppercase tracking-[0.2em] text-smoke">3 · Payment</p>
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-ink bg-mist/60 p-4">
              <span className="mt-0.5 grid h-5 w-5 place-items-center rounded-full border border-ink"><span className="h-2.5 w-2.5 rounded-full bg-ink" /></span>
              <div>
                <p className="text-sm font-medium">Cash on delivery</p>
                <p className="mt-1 text-xs text-smoke">Pay the courier when your order arrives. No card needed.</p>
              </div>
            </div>
            <div className="mt-5">
              <Field label="Order notes (optional)"><textarea rows={3} className="input" value={form.notes} onChange={set('notes')} placeholder="Delivery instructions, gift note…" /></Field>
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-ink/10 bg-white p-6 lg:sticky lg:top-28">
          <p className="text-[11px] uppercase tracking-[0.2em] text-smoke">Your order</p>
          <ul className="mt-5 space-y-4">
            {items.map((item) => (
              <li key={item.variantId} className="flex gap-3">
                <img src={item.image} alt="" className="h-20 w-16 rounded-lg object-cover" />
                <div className="flex-1 text-sm">
                  <p className="leading-snug">{item.name}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-smoke">{item.color} · {item.size} · ×{item.quantity}</p>
                </div>
                <span className="text-sm">{money(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-3 border-t border-ink/10 pt-5 text-sm">
            <div className="flex justify-between"><dt className="text-smoke">Subtotal</dt><dd>{money(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-smoke">Shipping</dt><dd>{shipping === 0 ? 'Free' : money(shipping)}</dd></div>
            <div className="flex justify-between text-base font-medium"><dt>Total</dt><dd>{money(total)}</dd></div>
          </dl>
          <button type="submit" disabled={busy} className="btn-dark mt-6 w-full">
            {busy ? <><Spinner className="h-4 w-4" /> Placing order…</> : 'Place order · Cash on delivery'}
          </button>
          <p className="mt-4 text-[11px] leading-relaxed text-smoke">By placing your order you agree to our terms and returns policy. We will confirm by email.</p>
        </aside>
      </form>
    </div>
  )
}
