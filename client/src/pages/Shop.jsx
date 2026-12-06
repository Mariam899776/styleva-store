import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard'
import { Breadcrumbs, EmptyState } from '../components/ui'
import { useCategories } from '../lib/useCategories'
import { useReveal } from '../lib/useReveal'

const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'popular', label: 'Best selling' },
  { value: 'discount', label: 'Biggest discount' }
]

const COLOR_SWATCHES = {
  black: '#0B0B0B', white: '#FFFFFF', cream: '#F3EDE3', beige: '#D9C7B2', sand: '#C9B49A',
  grey: '#9A9A9A', charcoal: '#3A3A3A', navy: '#1E2A44', blue: '#4A6FA5', olive: '#6B6B45',
  green: '#2F5D4A', burgundy: '#5C1F2B', red: '#B02A2A', pink: '#E9A8BA', brown: '#6B4A33', tan: '#B08A63'
}

function swatch(color) {
  return COLOR_SWATCHES[String(color).toLowerCase()] || '#CFCFCF'
}

export default function Shop() {
  const { slug } = useParams()
  const [params, setParams] = useSearchParams()
  const { categories } = useCategories()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const q = params.get('q') || ''
  const sort = params.get('sort') || 'featured'
  const page = Number(params.get('page') || 1)
  const sizes = params.get('size') ? params.get('size').split(',') : []
  const colors = params.get('color') ? params.get('color').split(',') : []
  const min = params.get('min') || ''
  const max = params.get('max') || ''
  const sale = params.get('sale') || ''
  const isNew = params.get('new') || ''

  const category = useMemo(() => categories.find((c) => c.slug === slug) || null, [categories, slug])
  const parent = useMemo(() => (category?.parent_id ? categories.find((c) => c.id === category.parent_id) : null), [categories, category])

  const update = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '' || (Array.isArray(value) && !value.length)) next.delete(key)
      else next.set(key, Array.isArray(value) ? value.join(',') : String(value))
    })
    if (!('page' in patch)) next.delete('page')
    setParams(next, { replace: true })
  }

  const toggleIn = (key, current, value) => {
    const set = new Set(current)
    if (set.has(value)) set.delete(value); else set.add(value)
    update({ [key]: Array.from(set) })
  }

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    api
      .products({
        category: slug || undefined, q: q || undefined, sort, page, per_page: 12,
        size: sizes, color: colors, min: min || undefined, max: max || undefined,
        sale: sale || undefined, new: isNew || undefined
      })
      .then((res) => { if (alive) setData(res) })
      .catch((err) => { if (alive) { setError(err.message || 'Could not load products.'); setData(null) } })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, q, sort, page, params.toString()])

  useReveal([data])

  const heading = q ? `Search: “${q}”` : category ? category.name : sale ? 'Sale' : isNew ? 'New arrivals' : 'All products'
  const crumbs = [
    { label: 'Shop', to: '/shop' },
    ...(parent ? [{ label: parent.name, to: `/shop/${parent.slug}` }] : []),
    ...(category ? [{ label: category.name }] : [])
  ]

  const activeChips = [
    ...sizes.map((s) => ({ label: `Size ${s}`, clear: () => toggleIn('size', sizes, s) })),
    ...colors.map((c) => ({ label: c, clear: () => toggleIn('color', colors, c) })),
    ...(min ? [{ label: `Min $${min}`, clear: () => update({ min: '' }) }] : []),
    ...(max ? [{ label: `Max $${max}`, clear: () => update({ max: '' }) }] : []),
    ...(sale ? [{ label: 'On sale', clear: () => update({ sale: '' }) }] : []),
    ...(isNew ? [{ label: 'New in', clear: () => update({ new: '' }) }] : [])
  ]

  const facets = data?.facets || { sizes: [], colors: [], price: { min: 0, max: 400 } }

  const FilterPanel = (
    <div className="space-y-8">
      <div>
        <p className="label">Price</p>
        <div className="flex items-center gap-2">
          <input type="number" inputMode="numeric" placeholder={String(Math.floor(facets.price.min || 0))} value={min} onChange={(e) => update({ min: e.target.value })} className="input py-2 text-sm" />
          <span className="text-smoke">–</span>
          <input type="number" inputMode="numeric" placeholder={String(Math.ceil(facets.price.max || 400))} value={max} onChange={(e) => update({ max: e.target.value })} className="input py-2 text-sm" />
        </div>
      </div>

      <div>
        <p className="label">Size</p>
        <div className="flex flex-wrap gap-2">
          {(facets.sizes.length ? facets.sizes.map((s) => s.value) : ['XS', 'S', 'M', 'L', 'XL', 'One size']).map((s) => (
            <button
              key={s}
              onClick={() => toggleIn('size', sizes, s)}
              className={`min-w-10 rounded-lg border px-3 py-2 text-xs transition ${sizes.includes(s) ? 'border-ink bg-ink text-white' : 'border-ink/15 hover:border-ink'}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="label">Colour</p>
        <div className="flex flex-wrap gap-2.5">
          {(facets.colors.length ? facets.colors.map((c) => c.value) : Object.keys(COLOR_SWATCHES).slice(0, 8)).map((c) => (
            <button
              key={c}
              onClick={() => toggleIn('color', colors, c)}
              title={c}
              aria-label={c}
              className={`h-8 w-8 rounded-full border-2 transition ${colors.includes(c) ? 'border-ink scale-110' : 'border-transparent hover:border-ink/30'}`}
              style={{ backgroundColor: swatch(c), boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.12)' }}
            />
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="label">More</p>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-smoke">
          <input type="checkbox" checked={Boolean(sale)} onChange={(e) => update({ sale: e.target.checked ? '1' : '' })} className="accent-ink" />
          On sale only
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-smoke">
          <input type="checkbox" checked={Boolean(isNew)} onChange={(e) => update({ new: e.target.checked ? '1' : '' })} className="accent-ink" />
          New arrivals
        </label>
      </div>

      <button onClick={() => setParams(new URLSearchParams(slug ? {} : {}), { replace: true })} className="text-[11px] uppercase tracking-[0.18em] text-smoke underline underline-offset-4 hover:text-ink">
        Clear all filters
      </button>
    </div>
  )

  return (
    <div className="container-x py-8">
      <Breadcrumbs items={crumbs} />

      <div className="mt-6 flex flex-col gap-2 border-b border-ink/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl leading-tight sm:text-5xl">{heading}</h1>
          <p className="mt-2 text-sm text-smoke">
            {loading ? 'Loading pieces…' : `${data?.total ?? 0} ${data?.total === 1 ? 'piece' : 'pieces'}`}
            {category?.parent_id && parent ? ` in ${parent.name}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setFiltersOpen(true)} className="btn-light px-5 py-2.5 text-[10px] lg:hidden">Filters</button>
          <label className="flex items-center gap-2 text-xs text-smoke">
            <span className="hidden sm:inline">Sort</span>
            <select value={sort} onChange={(e) => update({ sort: e.target.value })} className="rounded-full border border-ink/15 bg-white px-4 py-2.5 text-xs outline-none">
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
        </div>
      </div>

      {activeChips.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {activeChips.map((chip) => (
            <button key={chip.label} onClick={chip.clear} className="inline-flex items-center gap-2 rounded-full bg-mist px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-ink/70 transition hover:bg-ink hover:text-white">
              {chip.label} <span className="text-[10px]">✕</span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-28">{FilterPanel}</div>
        </aside>

        <div>
          {error && <p className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          {loading ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3">
              {Array.from({ length: 9 }).map((_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          ) : data?.products?.length ? (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3">
                {data.products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
              </div>
              {data.page_count > 1 && (
                <div className="mt-14 flex items-center justify-center gap-2">
                  <button disabled={page <= 1} onClick={() => update({ page: page - 1 })} className="rounded-full border border-ink/15 px-4 py-2 text-xs disabled:opacity-30">Previous</button>
                  {Array.from({ length: data.page_count }).slice(0, 7).map((_, i) => {
                    const n = i + 1
                    return (
                      <button key={n} onClick={() => update({ page: n })} className={`h-9 w-9 rounded-full text-xs transition ${n === page ? 'bg-ink text-white' : 'hover:bg-mist'}`}>{n}</button>
                    )
                  })}
                  <button disabled={page >= data.page_count} onClick={() => update({ page: page + 1 })} className="rounded-full border border-ink/15 px-4 py-2 text-xs disabled:opacity-30">Next</button>
                </div>
              )}
            </>
          ) : (
            <EmptyState
              title="Nothing matches those filters"
              body={q ? `We could not find anything for “${q}”. Try a different word or clear the filters.` : 'Try removing a filter or two, or browse the full collection.'}
              action="Browse all products"
              to="/shop"
            />
          )}
        </div>
      </div>

      {filtersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setFiltersOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-cream p-6">
            <div className="mb-6 flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.22em]">Filters</p>
              <button onClick={() => setFiltersOpen(false)} className="grid h-9 w-9 place-items-center rounded-full border border-ink/10">✕</button>
            </div>
            {FilterPanel}
            <button onClick={() => setFiltersOpen(false)} className="btn-dark mt-8 w-full">Show {data?.total ?? 0} results</button>
          </div>
        </div>
      )}
    </div>
  )
}
