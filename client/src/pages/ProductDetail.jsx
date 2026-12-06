import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { money, pct, formatDate } from '../lib/format'
import { Breadcrumbs, QtyStepper, Spinner, Stars, EmptyState } from '../components/ui'
import ProductCard from '../components/ProductCard'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useReveal } from '../lib/useReveal'
import { HeartIcon } from '../components/icons'

export default function ProductDetail() {
  const { slug } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeImage, setActiveImage] = useState(0)
  const [color, setColor] = useState(null)
  const [size, setSize] = useState(null)
  const [qty, setQty] = useState(1)
  const [tab, setTab] = useState('description')

  const { add } = useCart()
  const { has, toggle } = useWishlist()
  const { user } = useAuth()
  const toast = useToast()

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    setActiveImage(0)
    setQty(1)
    api.product(slug)
      .then((res) => {
        if (!alive) return
        setData(res)
        const variants = res.product?.variants || []
        const firstColor = variants.find((v) => v.stock > 0)?.color || variants[0]?.color || null
        setColor(firstColor)
        const firstSize = variants.find((v) => v.color === firstColor && v.stock > 0)?.size || null
        setSize(firstSize)
      })
      .catch((err) => alive && setError(err.message || 'Product not found.'))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [slug])

  useReveal([data])

  const product = data?.product
  const variants = product?.variants || []
  const colors = useMemo(() => {
    const map = new Map()
    variants.forEach((v) => { if (!map.has(v.color)) map.set(v.color, v.color_hex || '#111111') })
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }))
  }, [variants])
  const sizesForColor = useMemo(() => variants.filter((v) => v.color === color), [variants, color])
  const variant = useMemo(() => variants.find((v) => v.color === color && v.size === size) || null, [variants, color, size])
  const images = product?.images?.length ? product.images : []
  const discount = product ? pct(product.price, product.compare_at_price) : 0

  const addToCart = () => {
    if (!variant) { toast.error('Pick a size first.'); return }
    if (variant.stock < 1) { toast.error('That size is out of stock.'); return }
    add({
      variantId: variant.id, productId: product.id, slug: product.slug, name: product.name,
      image: images[0], size: variant.size, color: variant.color, price: Number(product.price), stock: variant.stock
    }, qty)
  }

  if (loading) {
    return (
      <div className="container-x grid gap-10 py-12 lg:grid-cols-2">
        <div className="skeleton aspect-[3/4] w-full rounded-3xl" />
        <div className="space-y-4">
          <div className="skeleton h-4 w-24" /><div className="skeleton h-10 w-3/4" /><div className="skeleton h-6 w-28" />
          <div className="skeleton h-24 w-full" /><div className="skeleton h-12 w-full" />
        </div>
      </div>
    )
  }

  if (error || !product) {
    return <div className="container-x py-16"><EmptyState title="We could not find that piece" body={error || 'It may have sold out.'} action="Back to shop" /></div>
  }

  const reviews = data.reviews || []
  const related = data.related || []

  return (
    <div className="container-x py-8">
      <Breadcrumbs items={[{ label: 'Shop', to: '/shop' }, { label: product.category_name, to: `/shop/${product.category_slug}` }, { label: product.name }]} />

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        {/* Gallery */}
        <div className="grid gap-3 sm:grid-cols-[76px_1fr]">
          <div className="order-2 flex gap-3 overflow-x-auto sm:order-1 sm:flex-col sm:overflow-visible hide-scrollbar">
            {images.map((src, i) => (
              <button key={src + i} onClick={() => setActiveImage(i)} className={`h-24 w-[76px] shrink-0 overflow-hidden rounded-xl border-2 transition ${activeImage === i ? 'border-ink' : 'border-transparent hover:border-ink/20'}`}>
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          <div className="order-1 overflow-hidden rounded-3xl bg-mist sm:order-2">
            <img src={images[activeImage]} alt={product.name} className="h-[420px] w-full object-cover sm:h-[620px]" />
          </div>
        </div>

        {/* Info */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="flex items-center gap-3">
            <p className="eyebrow">{product.category_name}</p>
            {product.is_new && <span className="rounded-full bg-blush px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em]">New</span>}
          </div>
          <h1 className="mt-3 font-display text-3xl leading-tight sm:text-4xl">{product.name}</h1>
          <div className="mt-3 flex items-center gap-3">
            <Stars rating={product.rating_avg} showCount count={product.rating_count} />
            <a href="#reviews" className="text-[11px] uppercase tracking-[0.16em] text-smoke underline underline-offset-4">Read reviews</a>
          </div>

          <div className="mt-5 flex items-end gap-3">
            <span className="text-2xl font-medium">{money(product.price)}</span>
            {discount > 0 && (
              <>
                <span className="text-base text-smoke line-through">{money(product.compare_at_price)}</span>
                <span className="rounded-full bg-blush px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]">Save {discount}%</span>
              </>
            )}
          </div>

          <p className="mt-5 text-sm leading-relaxed text-smoke">{product.description}</p>

          {/* Colour */}
          <div className="mt-7">
            <div className="flex items-center justify-between">
              <p className="label mb-0">Colour</p>
              <span className="text-[11px] uppercase tracking-[0.14em] text-smoke">{color}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {colors.map((c) => (
                <button
                  key={c.name}
                  onClick={() => { setColor(c.name); const firstAvailable = variants.find((v) => v.color === c.name && v.stock > 0); setSize(firstAvailable ? firstAvailable.size : null) }}
                  title={c.name}
                  aria-label={c.name}
                  className={`h-9 w-9 rounded-full border-2 transition ${color === c.name ? 'border-ink scale-105' : 'border-transparent hover:border-ink/30'}`}
                  style={{ backgroundColor: c.hex, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.12)' }}
                />
              ))}
            </div>
          </div>

          {/* Size */}
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <p className="label mb-0">Size</p>
              <button onClick={() => setTab('shipping')} className="text-[11px] uppercase tracking-[0.14em] text-smoke underline underline-offset-4">Size guide</button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {sizesForColor.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setSize(v.size)}
                  disabled={v.stock < 1}
                  className={`min-w-[52px] rounded-lg border px-3 py-2.5 text-xs transition ${size === v.size ? 'border-ink bg-ink text-white' : 'border-ink/15 hover:border-ink'} ${v.stock < 1 ? 'cursor-not-allowed text-ink/25 line-through' : ''}`}
                >
                  {v.size}
                </button>
              ))}
            </div>
            <p className={`mt-3 text-xs ${variant && variant.stock <= 3 && variant.stock > 0 ? 'text-blushdeep' : 'text-smoke'}`}>
              {variant ? (variant.stock > 3 ? 'In stock, ready to ship' : variant.stock > 0 ? `Only ${variant.stock} left in this size` : 'Out of stock in this size') : 'Select a size to see availability'}
            </p>
          </div>

          {/* Qty + CTA */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <QtyStepper value={qty} onChange={setQty} max={variant?.stock || 1} />
            <button onClick={addToCart} disabled={!variant || variant.stock < 1} className="btn-dark flex-1 min-w-[200px]">
              {variant && variant.stock < 1 ? 'Out of stock' : 'Add to bag'}
            </button>
            <button
              onClick={() => toggle(product.id)}
              aria-label="Save to wishlist"
              className={`grid h-12 w-12 place-items-center rounded-full border transition ${has(product.id) ? 'border-blush bg-blush/30 text-blushdeep' : 'border-ink/15 hover:border-ink'}`}
            >
              <HeartIcon className="h-4 w-4" filled={has(product.id)} />
            </button>
          </div>
          <p className="mt-4 text-[11px] uppercase tracking-[0.14em] text-smoke">Free shipping over $120 · Cash on delivery · 30-day returns</p>

          {/* Tabs */}
          <div className="mt-10 border-t border-ink/10 pt-6">
            <div className="flex gap-6">
              {[['description', 'Details'], ['shipping', 'Shipping & returns'], ['reviews', 'Reviews']].map(([key, label]) => (
                <button key={key} onClick={() => setTab(key)} className={`pb-3 text-[11px] uppercase tracking-[0.18em] transition ${tab === key ? 'border-b border-ink text-ink' : 'text-smoke hover:text-ink'}`}>{label}</button>
              ))}
            </div>
            <div className="mt-5 text-sm leading-relaxed text-smoke">
              {tab === 'description' && (
                <ul className="space-y-2">
                  {(product.details?.length ? product.details : ['Composition and care details coming soon.']).map((line) => (
                    <li key={line} className="flex gap-2"><span className="text-blushdeep">—</span>{line}</li>
                  ))}
                </ul>
              )}
              {tab === 'shipping' && (
                <div className="space-y-3">
                  <p>Orders ship within 1–2 business days. Standard delivery 2–5 business days. Free over $120, otherwise $9.</p>
                  <p>Cash on delivery is available on every order. Returns accepted within 30 days in original condition.</p>
                  <p><span className="text-ink">Size guide:</span> XS 32–34 · S 34–36 · M 36–38 · L 38–40 · XL 40–42 (in). One size fits most for accessories.</p>
                </div>
              )}
              {tab === 'reviews' && (
                <ReviewsBlock product={product} reviews={reviews} user={user} onAdded={() => api.product(slug).then(setData)} />
              )}
            </div>
          </div>
        </div>
      </div>

      <section id="reviews" className="mt-20 border-t border-ink/10 pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Customer reviews</p>
            <h2 className="mt-2 text-3xl">What people are saying</h2>
          </div>
          <div className="flex items-center gap-3">
            <Stars rating={product.rating_avg} size="text-lg" />
            <span className="text-sm text-smoke">{Number(product.rating_avg || 0).toFixed(1)} · {product.rating_count} reviews</span>
          </div>
        </div>
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-4">
            {reviews.length === 0 && <p className="text-sm text-smoke">No reviews yet. Be the first to write one.</p>}
            {reviews.map((r) => (
              <article key={r.id} className="card p-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{r.author_name || 'STYLEVA customer'}</p>
                  <Stars rating={r.rating} />
                </div>
                {r.title && <p className="mt-2 text-sm font-medium">{r.title}</p>}
                <p className="mt-2 text-sm leading-relaxed text-smoke">{r.body}</p>
                <p className="mt-3 text-[10px] uppercase tracking-[0.16em] text-smoke/70">{formatDate(r.created_at)} · Verified purchase</p>
              </article>
            ))}
          </div>
          <div className="card h-fit p-6">
            <p className="text-[11px] uppercase tracking-[0.18em] text-smoke">Write a review</p>
            <ReviewsBlock product={product} reviews={[]} user={user} compact onAdded={() => api.product(slug).then(setData)} />
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-20">
          <div className="flex items-end justify-between">
            <h2 className="text-3xl">You may also like</h2>
            <Link to={`/shop/${product.category_slug}`} className="link-line text-[11px] uppercase tracking-[0.18em]">More {product.category_name}</Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
            {related.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </div>
        </section>
      )}
    </div>
  )
}

function ReviewsBlock({ product, reviews = [], user, compact, onAdded }) {
  const [rating, setRating] = useState(5)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const { session } = useAuth()

  const submit = async (e) => {
    e.preventDefault()
    if (!user) { toast.error('Sign in to write a review.'); return }
    if (body.trim().length < 10) { toast.error('Tell us a little more (at least 10 characters).'); return }
    setBusy(true)
    try {
      await api.addReview(product.slug, { rating, title: title.trim(), body: body.trim() }, session?.access_token)
      toast.success('Thank you — your review is live.')
      setTitle(''); setBody(''); setRating(5)
      onAdded?.()
    } catch (err) {
      toast.error(err.message || 'Could not save your review.')
    } finally { setBusy(false) }
  }

  if (!compact) return null

  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => setRating(n)} className={`text-xl ${n <= rating ? 'text-blushdeep' : 'text-ink/20'}`} aria-label={`${n} stars`}>★</button>
        ))}
      </div>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Summary (optional)" className="input" />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder="How does it fit? How is the fabric?" className="input" />
      <button type="submit" disabled={busy} className="btn-dark w-full">{busy ? <Spinner className="h-4 w-4" /> : user ? 'Post review' : 'Sign in to review'}</button>
    </form>
  )
}
