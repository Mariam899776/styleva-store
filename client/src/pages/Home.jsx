import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { money } from '../lib/format'
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard'
import { SectionHeading, Stars } from '../components/ui'
import { useReveal } from '../lib/useReveal'

const px = (id, w = 1200) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`
const HERO = px(15032791, 1400)
const HERO_SMALL = px(31042862, 700)
const CATEGORY_IMAGES = {
  women: px(19052689, 900),
  men: px(27496864, 900),
  accessories: px(36933384, 900)
}
const COLLECTIONS = [
  { title: 'The Tailoring Edit', copy: 'Sharp shoulders, soft structure.', to: '/shop/women-jackets', image: px(19531049, 900) },
  { title: 'Everyday Denim', copy: 'Denim cut to move with you.', to: '/shop/women-jeans', image: px(30710023, 900) },
  { title: 'Evening Minimal', copy: 'Quiet pieces for late plans.', to: '/shop/women-dresses', image: px(29850173, 900) }
]
const REVIEWS = [
  { name: 'Layla H.', text: 'The wool blazer is the best thing in my wardrobe. Cut beautifully, arrived in two days.', rating: 5 },
  { name: 'Omar S.', text: 'Shirts fit exactly as described and the cotton feels far above the price.', rating: 5 },
  { name: 'Nour A.', text: 'Ordered the wide-leg trousers and went back for a second pair the same week.', rating: 4 }
]
const GALLERY = [px(33847264, 700), px(31753672, 700), px(15221799, 700), px(20387329, 700)]

export default function Home() {
  const [featured, setFeatured] = useState(null)
  const [arrivals, setArrivals] = useState(null)
  const [sale, setSale] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    Promise.all([
      api.products({ sort: 'popular', per_page: 8 }),
      api.products({ sort: 'newest', per_page: 4 }),
      api.products({ sale: 1, sort: 'discount', per_page: 4 })
    ])
      .then(([best, fresh, deals]) => {
        if (!alive) return
        setFeatured(best.products || [])
        setArrivals(fresh.products || [])
        setSale(deals.products || [])
      })
      .catch(() => alive && setError('We could not load the collection. Please refresh.'))
    return () => { alive = false }
  }, [])

  useReveal([featured, arrivals, sale])

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-mist">
        <div className="container-x grid items-center gap-10 py-12 lg:grid-cols-[1.05fr_1fr] lg:py-20">
          <div className="animate-fadeUp">
            <p className="eyebrow">Autumn / Winter 2026</p>
            <h1 className="mt-5 text-balance font-display text-[44px] leading-[0.95] sm:text-6xl lg:text-[76px]">
              Quiet luxury,<br /> cut for real life.
            </h1>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-smoke">
              Considered essentials in wool, cotton and silk. Made in small runs, designed to be worn for years, not seasons.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/shop" className="btn-dark">Shop now</Link>
              <Link to="/shop?new=1" className="btn-light">New arrivals</Link>
            </div>
            <dl className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-ink/10 pt-6 text-sm">
              <div><dt className="text-[10px] uppercase tracking-[0.18em] text-smoke">Shipping</dt><dd className="mt-1">Free over $120</dd></div>
              <div><dt className="text-[10px] uppercase tracking-[0.18em] text-smoke">Returns</dt><dd className="mt-1">30 days</dd></div>
              <div><dt className="text-[10px] uppercase tracking-[0.18em] text-smoke">Payment</dt><dd className="mt-1">Cash on delivery</dd></div>
            </dl>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-[28px]">
              <img src={HERO} alt="Model wearing the new season edit" className="img-zoom h-[380px] w-full object-cover sm:h-[520px] lg:h-[620px]" />
            </div>
            <div className="absolute -bottom-6 -left-4 hidden w-40 overflow-hidden rounded-2xl border-4 border-cream shadow-soft sm:block">
              <img src={HERO_SMALL} alt="" className="h-40 w-full object-cover" />
            </div>
            <div className="absolute right-4 top-4 rounded-full bg-white/90 px-4 py-2 text-[10px] uppercase tracking-[0.18em] backdrop-blur">
              New season edit
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-x py-20">
        <SectionHeading eyebrow="Shop by category" title="Built around three wardrobes" action="View all products" actionTo="/shop" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { slug: 'women', name: 'Women', copy: 'Tops, dresses, denim & more' },
            { slug: 'men', name: 'Men', copy: 'Shirts, tees, jackets & more' },
            { slug: 'accessories', name: 'Accessories', copy: 'Bags, shoes, belts & hats' }
          ].map((cat, i) => (
            <Link key={cat.slug} to={`/shop/${cat.slug}`} className="group relative overflow-hidden rounded-3xl reveal" style={{ transitionDelay: `${i * 80}ms` }}>
              <img src={CATEGORY_IMAGES[cat.slug]} alt={cat.name} className="img-zoom h-[380px] w-full object-cover sm:h-[440px]" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
              <div className="absolute inset-x-6 bottom-6 text-white">
                <p className="font-display text-3xl">{cat.name}</p>
                <p className="mt-1 text-xs text-white/75">{cat.copy}</p>
                <span className="mt-4 inline-block text-[10px] uppercase tracking-[0.22em] underline decoration-white/40 underline-offset-4 transition group-hover:decoration-white">Shop now</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured collections */}
      <section className="bg-white py-20">
        <div className="container-x">
          <SectionHeading eyebrow="Featured collections" title="Edits for the season" />
          <div className="grid gap-5 md:grid-cols-3">
            {COLLECTIONS.map((c, i) => (
              <Link key={c.title} to={c.to} className="group reveal" style={{ transitionDelay: `${i * 90}ms` }}>
                <div className="overflow-hidden rounded-3xl">
                  <img src={c.image} alt={c.title} className="img-zoom h-[300px] w-full object-cover sm:h-[360px]" />
                </div>
                <div className="mt-4 flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-xl">{c.title}</h3>
                    <p className="mt-1 text-sm text-smoke">{c.copy}</p>
                  </div>
                  <span className="mt-1 text-sm transition group-hover:translate-x-1">→</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Best sellers */}
      <section className="container-x py-20">
        <SectionHeading eyebrow="Best sellers" title="The pieces everyone keeps reordering" action="Shop best sellers" actionTo="/shop?sort=popular" />
        {error && <p className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {featured
            ? featured.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)
            : Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      </section>

      {/* Editorial banner */}
      <section className="bg-ink py-20 text-white">
        <div className="container-x grid items-center gap-10 lg:grid-cols-2">
          <div className="reveal">
            <p className="eyebrow text-white/50">The atelier</p>
            <h2 className="mt-4 text-balance font-display text-4xl leading-[1.05] sm:text-5xl">Made in small runs, finished by hand.</h2>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/70">
              Every STYLEVA piece starts with the fabric. We work with mills in Portugal and Italy on wool, cotton and silk, then cut in limited runs so nothing ends up in a landfill.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="btn-blush">Shop the edit</Link>
              <Link to="/shop/women-dresses" className="btn-ghost">See dresses</Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 reveal">
            <img src={px(26448305, 600)} alt="" className="h-56 w-full rounded-2xl object-cover sm:h-72" />
            <img src={px(37233404, 600)} alt="" className="mt-6 h-56 w-full rounded-2xl object-cover sm:h-72" />
          </div>
        </div>
      </section>

      {/* New arrivals */}
      <section className="container-x py-20">
        <SectionHeading eyebrow="Just landed" title="New arrivals" action="See everything new" actionTo="/shop?new=1" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
          {arrivals
            ? arrivals.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)
            : Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      </section>

      {/* Sale band */}
      <section className="bg-blush/40 py-16">
        <div className="container-x flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div className="reveal">
            <p className="eyebrow">Final markdowns</p>
            <h2 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">Up to 40% off the season</h2>
            <p className="mt-3 max-w-md text-sm text-ink/70">Last pieces in limited sizes. Once they are gone, they do not come back.</p>
          </div>
          <Link to="/shop?sale=1" className="btn-dark reveal">Shop sale</Link>
        </div>
        <div className="container-x mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
          {sale
            ? sale.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)
            : Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      </section>

      {/* Reviews */}
      <section className="container-x py-20">
        <SectionHeading eyebrow="Customer reviews" title="4.8 out of 5 from 2,140 customers" center />
        <div className="grid gap-5 md:grid-cols-3">
          {REVIEWS.map((r, i) => (
            <figure key={r.name} className="card p-7 reveal" style={{ transitionDelay: `${i * 80}ms` }}>
              <Stars rating={r.rating} />
              <blockquote className="mt-4 text-[15px] leading-relaxed text-ink/80">“{r.text}”</blockquote>
              <figcaption className="mt-5 text-[11px] uppercase tracking-[0.18em] text-smoke">{r.name} · Verified buyer</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Gallery */}
      <section className="container-x pb-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {GALLERY.map((src, i) => (
            <div key={src} className="group overflow-hidden rounded-2xl reveal" style={{ transitionDelay: `${i * 60}ms` }}>
              <img src={src} alt="" className="img-zoom h-56 w-full object-cover sm:h-64" />
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-[10px] uppercase tracking-[0.24em] text-smoke">@styleva · tagged on instagram</p>
      </section>
    </div>
  )
}
