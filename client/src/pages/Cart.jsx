import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { money } from '../lib/format'
import { QtyStepper, EmptyState } from '../components/ui'

export default function Cart() {
  const { items, setQty, remove, subtotal, count } = useCart()
  const navigate = useNavigate()
  const shipping = subtotal === 0 ? 0 : subtotal >= 120 ? 0 : 9

  if (items.length === 0) {
    return (
      <div className="container-x py-16">
        <h1 className="font-display text-4xl">Your bag</h1>
        <div className="mt-8">
          <EmptyState title="Your bag is empty" body="Start with the new season edit — pieces that work with everything you already own." action="Shop now" />
        </div>
      </div>
    )
  }

  return (
    <div className="container-x py-10">
      <div className="flex items-end justify-between">
        <h1 className="font-display text-4xl">Your bag</h1>
        <p className="text-sm text-smoke">{count} {count === 1 ? 'item' : 'items'}</p>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <ul className="divide-y divide-ink/10 border-y border-ink/10">
            {items.map((item) => (
              <li key={item.variantId} className="flex gap-4 py-6 sm:gap-6">
                <Link to={`/product/${item.slug}`} className="shrink-0">
                  <img src={item.image} alt={item.name} className="h-32 w-24 rounded-xl object-cover sm:h-40 sm:w-32" />
                </Link>
                <div className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link to={`/product/${item.slug}`} className="text-sm font-medium hover:underline sm:text-base">{item.name}</Link>
                      <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-smoke">{item.color} · Size {item.size}</p>
                      {item.stock && item.stock <= 3 && <p className="mt-1 text-[11px] text-blushdeep">Only {item.stock} left</p>}
                    </div>
                    <p className="text-sm font-medium">{money(item.price * item.quantity)}</p>
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <QtyStepper value={item.quantity} max={item.stock || 10} onChange={(q) => setQty(item.variantId, q)} />
                    <button onClick={() => remove(item.variantId)} className="text-[11px] uppercase tracking-[0.16em] text-smoke underline underline-offset-4 hover:text-ink">Remove</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/shop" className="mt-6 inline-block text-[11px] uppercase tracking-[0.18em] underline underline-offset-4">Continue shopping</Link>
        </div>

        <aside className="h-fit rounded-2xl border border-ink/10 bg-white p-6 lg:sticky lg:top-28">
          <p className="text-[11px] uppercase tracking-[0.2em] text-smoke">Order summary</p>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-smoke">Subtotal</dt><dd>{money(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-smoke">Shipping</dt><dd>{shipping === 0 ? 'Free' : money(shipping)}</dd></div>
            <div className="flex justify-between border-t border-ink/10 pt-3 text-base font-medium"><dt>Total</dt><dd>{money(subtotal + shipping)}</dd></div>
          </dl>
          <button onClick={() => navigate('/checkout')} className="btn-dark mt-6 w-full">Checkout</button>
          <p className="mt-4 text-center text-[11px] text-smoke">Cash on delivery · Secure checkout</p>
        </aside>
      </div>
    </div>
  )
}
