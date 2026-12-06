import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useCategories } from '../lib/useCategories'
import { money } from '../lib/format'
import { SearchIcon, HeartIcon, UserIcon, BagIcon, CloseIcon } from './icons'

function SearchPanel({ open, onClose }) {
  const [term, setTerm] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const inputRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 60)
    else { setTerm(''); setResults([]) }
  }, [open])

  useEffect(() => {
    if (!open) return
    if (term.trim().length < 2) { setResults([]); return }
    let alive = true
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?q=${encodeURIComponent(term.trim())}&per_page=5`)
        const data = await res.json()
        if (alive) setResults(data.products || [])
      } catch { /* ignore */ } finally { if (alive) setLoading(false) }
    }, 260)
    return () => { alive = false; clearTimeout(timer) }
  }, [term, open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative mx-auto mt-0 w-full bg-cream px-5 pb-8 pt-6 shadow-soft sm:px-8">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center gap-3 border-b border-ink/15 pb-4">
            <SearchIcon className="h-5 w-5 shrink-0 text-smoke" />
            <input
              ref={inputRef}
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && term.trim()) { onClose(); navigate(`/search?q=${encodeURIComponent(term.trim())}`) }
                if (e.key === 'Escape') onClose()
              }}
              placeholder="Search for dresses, denim, bags…"
              className="w-full bg-transparent text-lg outline-none placeholder:text-smoke/60"
            />
            <button onClick={onClose} className="text-xs uppercase tracking-[0.18em] text-smoke hover:text-ink">Close</button>
          </div>
          <div className="mt-4">
            {loading && <p className="text-sm text-smoke">Searching…</p>}
            {!loading && term.trim().length >= 2 && results.length === 0 && <p className="text-sm text-smoke">No matches yet. Try "dress", "denim" or "bag".</p>}
            {results.length > 0 && (
              <ul className="divide-y divide-ink/10">
                {results.map((p) => (
                  <li key={p.id}>
                    <Link to={`/product/${p.slug}`} onClick={onClose} className="flex items-center gap-4 py-3 transition hover:opacity-70">
                      <img src={p.image} alt="" className="h-16 w-12 rounded-lg object-cover" />
                      <span className="flex-1">
                        <span className="block text-sm">{p.name}</span>
                        <span className="block text-[11px] uppercase tracking-[0.14em] text-smoke">{p.category_name}</span>
                      </span>
                      <span className="text-sm">{money(p.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Header() {
  const { categories } = useCategories()
  const { count, openDrawer } = useCart()
  const { ids: wishlistIds } = useWishlist()
  const { user } = useAuth()
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [openGroup, setOpenGroup] = useState(null)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => { setMenuOpen(false); setSearchOpen(false) }, [location.pathname, location.search])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    document.body.style.overflow = menuOpen || searchOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [menuOpen, searchOpen])

  const groups = useMemo(() => {
    const tops = categories.filter((c) => !c.parent_id).sort((a, b) => a.position - b.position)
    return tops.map((t) => ({ ...t, children: categories.filter((c) => c.parent_id === t.id) }))
  }, [categories])

  return (
    <>
      <div className="bg-ink text-white">
        <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_18px,black_calc(100%-18px),transparent)] [-webkit-mask-image:linear-gradient(to_right,transparent,black_18px,black_calc(100%-18px),transparent)]">
          <div className="flex w-max animate-marquee gap-10 whitespace-nowrap py-2.5 text-[10px] uppercase tracking-[0.26em]">
            {Array.from({ length: 2 }).map((_, block) => (
              <div key={block} className="flex gap-10">
                <span>Free shipping over $120</span><span className="text-blush">✦</span>
                <span>30-day easy returns</span><span className="text-blush">✦</span>
                <span>New season drop — up to 40% off</span><span className="text-blush">✦</span>
                <span>Cash on delivery available</span><span className="text-blush">✦</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <header className={`sticky top-0 z-40 border-b transition-all duration-300 ${scrolled ? 'border-ink/10 bg-cream/90 backdrop-blur-md' : 'border-transparent bg-cream'}`}>
        <div className="container-x flex h-16 items-center justify-between gap-4 sm:h-20">
          <div className="flex items-center gap-3 lg:hidden">
            <button onClick={() => setMenuOpen(true)} aria-label="Open menu" className="grid h-10 w-10 place-items-center rounded-full border border-ink/10">
              <span className="space-y-1">
                <span className="block h-px w-4 bg-ink" />
                <span className="block h-px w-4 bg-ink" />
                <span className="block h-px w-4 bg-ink" />
              </span>
            </button>
          </div>

          <Link to="/" className="font-display text-2xl tracking-[0.32em] sm:text-[26px]">STYLEVA</Link>

          <nav className="hidden items-center gap-8 lg:flex">
            {groups.map((group) => (
              <div key={group.id} className="group relative">
                <Link to={`/shop/${group.slug}`} className="link-line text-[11px] font-medium uppercase tracking-[0.18em]">
                  {group.name}
                </Link>
                {group.children.length > 0 && (
                  <div className="invisible absolute left-1/2 top-full z-50 w-56 -translate-x-1/2 pt-6 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100">
                    <div className="rounded-2xl border border-ink/10 bg-white p-3 shadow-soft">
                      {group.children.map((child) => (
                        <Link key={child.id} to={`/shop/${child.slug}`} className="block rounded-lg px-3 py-2 text-sm text-smoke transition hover:bg-mist hover:text-ink">
                          {child.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
            <NavLink to="/shop?new=1" className="link-line text-[11px] font-medium uppercase tracking-[0.18em]">New In</NavLink>
            <NavLink to="/shop?sale=1" className="link-line text-[11px] font-medium uppercase tracking-[0.18em] text-blushdeep">Sale</NavLink>
          </nav>

          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
            <button onClick={() => setSearchOpen(true)} aria-label="Search" className="grid h-10 w-10 place-items-center rounded-full text-ink transition hover:bg-mist">
              <SearchIcon className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
            </button>
            <Link to="/account/wishlist" aria-label="Wishlist" className="relative hidden h-10 w-10 place-items-center rounded-full text-ink transition hover:bg-mist sm:grid">
              <HeartIcon className="h-5 w-5" />
              {wishlistIds.length > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-blush px-1 text-[9px] font-semibold">{wishlistIds.length}</span>}
            </Link>
            <Link to={user ? '/account' : '/login'} aria-label="Account" className="grid h-10 w-10 place-items-center rounded-full text-ink transition hover:bg-mist">
              <UserIcon className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
            </Link>
            <button onClick={openDrawer} aria-label="Open bag" className="relative grid h-10 w-10 place-items-center rounded-full text-ink transition hover:bg-mist">
              <BagIcon className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
              {count > 0 && <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-ink px-1 text-[9px] font-semibold text-white">{count}</span>}
            </button>
          </div>
        </div>
      </header>

      <SearchPanel open={searchOpen} onClose={() => setSearchOpen(false)} />

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <div className="relative h-full w-[86%] max-w-sm overflow-y-auto bg-cream p-6 shadow-soft">
            <div className="flex items-center justify-between">
              <span className="font-display text-xl tracking-[0.3em]">STYLEVA</span>
              <button onClick={() => setMenuOpen(false)} aria-label="Close menu" className="grid h-9 w-9 place-items-center rounded-full border border-ink/10 text-ink"><CloseIcon className="h-4 w-4" /></button>
            </div>
            <nav className="mt-8 space-y-1">
              {groups.map((group) => (
                <div key={group.id} className="border-b border-ink/10 pb-1">
                  <button
                    onClick={() => setOpenGroup(openGroup === group.id ? null : group.id)}
                    className="flex w-full items-center justify-between py-3 text-left text-sm uppercase tracking-[0.16em]"
                  >
                    {group.name}
                    <span className="text-xs text-smoke">{openGroup === group.id ? '−' : '+'}</span>
                  </button>
                  {openGroup === group.id && (
                    <div className="pb-2 pl-3">
                      <Link to={`/shop/${group.slug}`} className="block py-1.5 text-sm text-smoke">Shop all {group.name}</Link>
                      {group.children.map((child) => (
                        <Link key={child.id} to={`/shop/${child.slug}`} className="block py-1.5 text-sm text-smoke">{child.name}</Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <Link to="/shop?new=1" className="block border-b border-ink/10 py-3 text-sm uppercase tracking-[0.16em]">New In</Link>
              <Link to="/shop?sale=1" className="block border-b border-ink/10 py-3 text-sm uppercase tracking-[0.16em] text-blushdeep">Sale</Link>
              <Link to="/account" className="block py-3 text-sm uppercase tracking-[0.16em]">My account</Link>
              <Link to="/account/wishlist" className="block py-3 text-sm uppercase tracking-[0.16em]">Wishlist ({wishlistIds.length})</Link>
            </nav>
            <p className="mt-10 text-xs text-smoke">Free shipping over $120 · 30-day returns</p>
          </div>
        </div>
      )}
    </>
  )
}
