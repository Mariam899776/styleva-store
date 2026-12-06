import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { money } from '../lib/format'
import { QtyStepper } from './ui'

export default function CartDrawer() {
  const { drawerOpen, closeDrawer, items, subtotal, setQty, remove, count } = useCart()
  const shipping = subtotal > 0 && subtotal < 120 ? 9 : 0

  return (
    <div className={`fixed inset-0 z-50 transition ${drawerOpen ? 'visible' : 'invisible'}`} aria-hidden={!drawerOpen}>
      <div className={`absolute inset-0 bg-ink/40 backdrop-blur-sm transition-opacity duration-300 ${drawerOpen ? 'opacity-100' : 'opacity-0'}`} onClick={closeDrawer} />
      <aside className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-cream shadow-soft transition-transform duration-300 ease-out ${drawerOpen ? 'translate-x-0' : 'translate-x-full'}`} role="dialog" aria-label="Shopping bag">
        <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
          <p className="text-[11px] uppercase tracking-[0.22em]">Your bag ({count})</p>
          <button onClick={closeDrawer} aria-label="Close bag" className="grid h-9 w-9 place-items-center rounded-full border border-ink/10 transition hover:bg-mist">✕</button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <p className="font-display text-2xl">Your bag is empty</p>
            <p className="text-sm text-smoke">Pieces you add will show up here.</p>
            <Link to="/shop" onClick={closeDrawer} className="btn-dark mt-2">Start shopping</Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <ul className="divide-y divide-ink/10">
                {items.map((item) => (
                  <li key={item.variantId} className="flex gap-4 py-4">
                    <Link to={`/product/${item.slug}`} onClick={closeDrawer} className="shrink-0">
                      <img src={item.image} alt={item.name} className="h-24 w-20 rounded-xl object-cover" />
                    </Link>
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm leading-snug">{item.name}</p>
                          <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-smoke">{item.color} · {item.size}</p>
                        </div>
                        <button onClick={() => remove(item.variantId)} aria-label="Remove item" className="text-xs text-smoke transition hover:text-ink">✕</button>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <QtyStepper size="sm" value={item.quantity} max={item.stock || 10} onChange={(q) => setQty(item.variantId, q)} />
                        <span className="text-sm">{money(item.price * item.quantity)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-ink/10 px-6 py-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-smoke">Subtotal</span>
                <span className="font-medium">{money(subtotal)}</span>
              </div>
              <p className="mt-1 text-[11px] text-smoke">{shipping === 0 ? 'Free shipping unlocked.' : `Add ${money(120 - subtotal)} more for free shipping.`}</p>
              <div className="mt-4 grid gap-2">
                <Link to="/checkout" onClick={closeDrawer} className="btn-dark w-full">Checkout</Link>
                <Link to="/cart" onClick={closeDrawer} className="btn-light w-full">View bag</Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
