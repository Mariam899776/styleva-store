import { Link } from 'react-router-dom'
import Newsletter from './Newsletter'
import { useCategories } from '../lib/useCategories'

export default function Footer() {
  const { categories } = useCategories()
  const tops = categories.filter((c) => !c.parent_id)
  const year = new Date().getFullYear()

  return (
    <footer className="mt-24 bg-ink text-white">
      <div className="container-x grid gap-12 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-20">
        <Newsletter />
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-white/50">Shop</p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              {tops.map((c) => (
                <li key={c.id}><Link to={`/shop/${c.slug}`} className="transition hover:text-white">{c.name}</Link></li>
              ))}
              <li><Link to="/shop?new=1" className="transition hover:text-white">New in</Link></li>
              <li><Link to="/shop?sale=1" className="transition hover:text-white">Sale</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-white/50">Help</p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li><Link to="/account/orders" className="transition hover:text-white">Track an order</Link></li>
              <li><Link to="/cart" className="transition hover:text-white">Shopping bag</Link></li>
              <li><Link to="/account" className="transition hover:text-white">My account</Link></li>
              <li><span className="cursor-default">Shipping &amp; returns</span></li>
              <li><span className="cursor-default">Size guide</span></li>
            </ul>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-white/50">Studio</p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li><span className="cursor-default">Our story</span></li>
              <li><span className="cursor-default">Sustainability</span></li>
              <li><span className="cursor-default">Careers</span></li>
              <li><span className="cursor-default">Press</span></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-4 py-6 text-[11px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} STYLEVA. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <span>Cash on delivery</span>
            <span>Visa</span>
            <span>Mastercard</span>
            <span>Secure checkout</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
