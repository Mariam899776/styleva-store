import { Link } from 'react-router-dom'
import { money, pct } from '../lib/format'
import { useWishlist } from '../context/WishlistContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { useState } from 'react'
import { HeartIcon } from './icons'

export default function ProductCard({ product, index = 0 }) {
  const { has, toggle } = useWishlist()
  const { add } = useCart()
  const toast = useToast()
  const [quickBusy, setQuickBusy] = useState(false)
  const images = product.images?.length ? product.images : [product.image].filter(Boolean)
  const primary = images[0]
  const secondary = images[1] || primary
  const discount = pct(product.price, product.compare_at_price)
  const saved = has(product.id)
  const sizes = product.sizes || []

  const quickAdd = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    const size = sizes[0]
    if (!size) return
    setQuickBusy(true)
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(product.slug)}`)
      const data = await res.json()
      const variant = (data.product?.variants || []).find((v) => v.size === size && v.stock > 0)
      if (!variant) { toast.error('That size just sold out.'); return }
      add({
        variantId: variant.id, productId: product.id, slug: product.slug, name: product.name,
        image: primary, size: variant.size, color: variant.color, price: Number(product.price), stock: variant.stock
      })
      toast.success(`${product.name} added to your bag.`)
    } catch {
      toast.error('Could not add that to your bag.')
    } finally {
      setQuickBusy(false)
    }
  }

  return (
    <article className="group relative reveal" style={{ transitionDelay: `${Math.min(index, 8) * 60}ms` }}>
      <Link to={`/product/${product.slug}`} className="block">
        <div className="relative overflow-hidden rounded-2xl bg-mist">
          <div className="aspect-[3/4] w-full">
            <img src={primary} alt={product.name} loading="lazy" className="img-zoom h-full w-full object-cover" />
            {secondary && secondary !== primary && (
              <img src={secondary} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
            )}
          </div>
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {discount > 0 && <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">-{discount}%</span>}
            {product.is_new && <span className="rounded-full bg-blush px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">New</span>}
          </div>
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(product.id) }}
            aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
            className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-sm backdrop-blur transition hover:scale-105 ${saved ? 'text-blushdeep' : 'text-ink'}`}
          >
            <HeartIcon className="h-4 w-4" filled={saved} />
          </button>
          <div className="absolute inset-x-3 bottom-3 translate-y-3 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <button type="button" onClick={quickAdd} disabled={quickBusy || !sizes.length} className="w-full rounded-full bg-white/95 py-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink backdrop-blur transition hover:bg-ink hover:text-white disabled:opacity-60">
              {quickBusy ? 'Adding…' : sizes.length ? `Quick add · ${sizes[0]}` : 'View options'}
            </button>
          </div>
        </div>
        <div className="mt-3.5 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-medium leading-snug">{product.name}</h3>
            <p className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-smoke">{product.category_name}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium">{money(product.price)}</p>
            {discount > 0 && <p className="text-xs text-smoke line-through">{money(product.compare_at_price)}</p>}
          </div>
        </div>
      </Link>
    </article>
  )
}

export function ProductCardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-[3/4] w-full rounded-2xl" />
      <div className="skeleton mt-4 h-3 w-3/4 rounded" />
      <div className="skeleton mt-2 h-3 w-1/3 rounded" />
    </div>
  )
}
