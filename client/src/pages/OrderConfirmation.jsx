import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { money, formatDate } from '../lib/format'
import { Spinner, EmptyState } from '../components/ui'
import { useAuth } from '../context/AuthContext'

export default function OrderConfirmation() {
  const { number } = useParams()
  const location = useLocation()
  const { session } = useAuth()
  const [order, setOrder] = useState(location.state?.order || null)
  const [loading, setLoading] = useState(!location.state?.order)
  const [error, setError] = useState('')

  useEffect(() => {
    if (order) return
    let alive = true
    api.order(number, session?.access_token)
      .then((data) => alive && setOrder(data.order))
      .catch((err) => alive && setError(err.message || 'Order not found.'))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [number, session, order])

  if (loading) return <div className="grid min-h-[50vh] place-items-center"><Spinner className="h-7 w-7" /></div>
  if (error || !order) return <div className="container-x py-16"><EmptyState title="We could not find that order" body={error} action="Back to shop" /></div>

  const items = order.items || []

  return (
    <div className="container-x max-w-3xl py-14">
      <div className="rounded-3xl border border-ink/10 bg-white p-8 text-center sm:p-12">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-blush text-2xl">✓</div>
        <p className="eyebrow mt-6">Order confirmed</p>
        <h1 className="mt-3 font-display text-4xl">Thank you, {order.shipping_address?.full_name?.split(' ')[0] || 'friend'}.</h1>
        <p className="mt-3 text-sm text-smoke">
          Your order <span className="font-medium text-ink">{order.order_number}</span> is confirmed. We will email {order.email} as soon as it ships.
        </p>
        <p className="mt-1 text-xs text-smoke">Placed {formatDate(order.created_at)} · Cash on delivery</p>
      </div>

      <div className="mt-8 rounded-2xl border border-ink/10 bg-white p-6">
        <p className="text-[11px] uppercase tracking-[0.2em] text-smoke">Items</p>
        <ul className="mt-4 divide-y divide-ink/10">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-4 py-4">
              {item.image_url && <img src={item.image_url} alt="" className="h-20 w-16 rounded-lg object-cover" />}
              <div className="flex-1">
                <p className="text-sm">{item.product_name}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-smoke">{item.color} · {item.size} · ×{item.quantity}</p>
              </div>
              <span className="text-sm">{money(item.line_total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-smoke">Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-smoke">Shipping</dt><dd>{Number(order.shipping) === 0 ? 'Free' : money(order.shipping)}</dd></div>
          <div className="flex justify-between text-base font-medium"><dt>Total</dt><dd>{money(order.total)}</dd></div>
        </dl>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-ink/10 bg-white p-6 text-sm">
          <p className="text-[11px] uppercase tracking-[0.2em] text-smoke">Shipping to</p>
          <p className="mt-3 leading-relaxed">
            {order.shipping_address?.full_name}<br />
            {order.shipping_address?.line1}{order.shipping_address?.line2 ? <>, {order.shipping_address.line2}</> : null}<br />
            {order.shipping_address?.city}{order.shipping_address?.state ? `, ${order.shipping_address.state}` : ''} {order.shipping_address?.postal_code}<br />
            {order.shipping_address?.country}<br />
            {order.phone}
          </p>
        </div>
        <div className="rounded-2xl border border-ink/10 bg-white p-6 text-sm">
          <p className="text-[11px] uppercase tracking-[0.2em] text-smoke">What happens next</p>
          <ol className="mt-3 space-y-2 text-smoke">
            <li>1. We pack your order within 1–2 business days.</li>
            <li>2. The courier calls you before delivery.</li>
            <li>3. You pay cash when it arrives.</li>
          </ol>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/shop" className="btn-dark">Continue shopping</Link>
        <Link to="/account/orders" className="btn-light">My orders</Link>
      </div>
    </div>
  )
}
