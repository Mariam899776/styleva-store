const express = require('express')
const cors = require('cors')
const { createClient } = require('@supabase/supabase-js')
const { toCents, fromCents, toDecimalString } = require('./money.js')
const { likeTerm, summariseCustomers } = require('./util.js')

const SUPABASE_URL = process.env.SUPABASE_URL
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const ANON_KEY = process.env.SUPABASE_ANON_KEY

const db = createClient(SUPABASE_URL, SERVICE_KEY || ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
})

const app = express()
app.disable('x-powered-by')

// The client is built and served by this same app, so it needs no CORS at all.
// ALLOWED_ORIGINS is only for a separate front-end origin, such as a dev server.
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean)
app.use(cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true)          // same origin, or a server to server call
    return cb(null, allowedOrigins.includes(origin))
  },
  credentials: false
}))
app.use('/api/admin/uploads', express.json({ limit: '6mb' }))
app.use(express.json({ limit: '200kb' }))

const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)


// A small in-memory limiter for the public write endpoints. It is per instance, so it
// is a speed bump rather than a wall: enough to stop a script hammering the order and
// newsletter routes, which is what was missing.
const buckets = new Map()
function publicLimiter(name, max, windowMs) {
  return (req, res, next) => {
    const key = name + ':' + (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim()
    const now = Date.now()
    const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs)
    hits.push(now)
    buckets.set(key, hits)
    if (buckets.size > 5000) buckets.clear()
    if (hits.length > max) return res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' })
    return next()
  }
}

function httpError(status, message) {
  const err = new Error(message)
  err.status = status
  return err
}

// The whole identity check. The token is sent by the browser and checked with Supabase,
// so the server never trusts a user id that came from the page.
async function currentUser(req) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return null
  const { data, error } = await db.auth.getUser(token)
  if (error || !data?.user) return null
  return data.user
}

async function requireUser(req) {
  const user = await currentUser(req)
  if (!user) throw httpError(401, 'Please sign in to continue.')
  return user
}

// Admin is a flag on the user's own profile row, read from the database on every call,
// so revoking it takes effect immediately and hiding a button in the UI is not enough.
async function requireAdmin(req) {
  const user = await requireUser(req)
  const { data } = await db.from('profiles').select('is_admin').eq('id', user.id).maybeSingle()
  if (!data?.is_admin) throw httpError(403, 'Admin access required.')
  return user
}

const DEFAULT_SETTINGS = {
  id: 1, store_name: 'STYLEVA', logo_url: null, currency: 'USD', shipping_fee: 9,
  free_shipping_threshold: 120, cod_enabled: true, card_enabled: false,
  announcement: 'Free shipping over $120', discount_percent: 0, support_email: ''
}

async function storeSettings() {
  const { data, error } = await db.from('store_settings').select('*').eq('id', 1).maybeSingle()
  if (error || !data) return { ...DEFAULT_SETTINGS }
  return { ...DEFAULT_SETTINGS, ...data }
}

function card(product) {
  const images = (product.product_images || []).slice().sort((a, b) => a.position - b.position).map((i) => i.url)
  const variants = product.product_variants || []
  const sizes = Array.from(new Set(variants.filter((v) => v.stock > 0).map((v) => v.size)))
  const colors = Array.from(new Set(variants.map((v) => v.color)))
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    price: Number(product.price),
    compare_at_price: product.compare_at_price ? Number(product.compare_at_price) : null,
    currency: product.currency,
    category_name: product.categories?.name || '',
    category_slug: product.categories?.slug || '',
    image: images[0] || null,
    images,
    sizes,
    colors,
    is_new: product.is_new,
    is_featured: product.is_featured,
    rating_avg: Number(product.rating_avg),
    rating_count: product.rating_count,
    sold_count: product.sold_count,
    created_at: product.created_at
  }
}

const PRODUCT_SELECT = 'id, slug, name, description, details, price, compare_at_price, currency, is_featured, is_new, is_active, rating_avg, rating_count, sold_count, created_at, category_id, categories(name, slug), product_images(url, position), product_variants(id, size, color, color_hex, stock)'

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------
app.get('/api/health', asyncRoute(async (req, res) => {
  const { count, error } = await db.from('products').select('id', { count: 'exact', head: true })
  res.json({ ok: !error, products: count || 0, time: new Date().toISOString() })
}))

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------
app.get('/api/categories', asyncRoute(async (req, res) => {
  const [{ data: categories, error }, { data: products, error: pErr }] = await Promise.all([
    db.from('categories').select('id, slug, name, parent_id, position').order('position'),
    db.from('products').select('category_id').eq('is_active', true)
  ])
  if (error) throw httpError(500, error.message)
  if (pErr) throw httpError(500, pErr.message)
  const counts = {}
  ;(products || []).forEach((p) => { counts[p.category_id] = (counts[p.category_id] || 0) + 1 })
  const list = (categories || []).map((c) => ({ ...c, product_count: counts[c.id] || 0 }))
  // Roll child counts up to their parent so "Women" shows a real number.
  list.filter((c) => !c.parent_id).forEach((parent) => {
    parent.product_count += list.filter((c) => c.parent_id === parent.id).reduce((sum, c) => sum + c.product_count, 0)
  })
  res.json({ categories: list })
}))

app.get('/api/products', asyncRoute(async (req, res) => {
  const { category, q, sort = 'featured', page = '1', per_page = '12', size, color, min, max, sale, new: isNew, ids } = req.query
  const limit = Math.min(Math.max(parseInt(per_page, 10) || 12, 1), 48)
  const currentPage = Math.max(parseInt(page, 10) || 1, 1)

  let categoryIds = null
  if (category) {
    const { data: cat } = await db.from('categories').select('id').eq('slug', category).maybeSingle()
    if (!cat) return res.json({ products: [], total: 0, page: 1, per_page: limit, page_count: 0, facets: { sizes: [], colors: [], price: { min: 0, max: 0 } } })
    const { data: children } = await db.from('categories').select('id').eq('parent_id', cat.id)
    categoryIds = [cat.id, ...(children || []).map((c) => c.id)]
  }

  const { data, error } = await db.from('products').select(PRODUCT_SELECT).eq('is_active', true).order('created_at', { ascending: false })
  if (error) throw httpError(500, error.message)

  let list = (data || []).map((p) => ({ ...p, card: card(p) }))

  if (categoryIds) list = list.filter((p) => categoryIds.includes(p.category_id))
  if (q) {
    const needle = String(q).toLowerCase().trim()
    list = list.filter((p) => (p.name + ' ' + p.description + ' ' + (p.categories?.name || '')).toLowerCase().includes(needle))
  }
  if (ids) {
    const wanted = String(ids).split(',').filter(Boolean)
    list = list.filter((p) => wanted.includes(p.id))
  }
  const sizes = size ? String(size).split(',').filter(Boolean) : null
  const colors = color ? String(color).split(',').filter(Boolean) : null
  if (sizes) list = list.filter((p) => (p.product_variants || []).some((v) => sizes.includes(v.size) && v.stock > 0))
  if (colors) list = list.filter((p) => (p.product_variants || []).some((v) => colors.includes(v.color) && v.stock > 0))
  if (min) list = list.filter((p) => toCents(p.price) >= toCents(min))
  if (max) list = list.filter((p) => toCents(p.price) <= toCents(max))
  if (sale) list = list.filter((p) => p.compare_at_price && toCents(p.compare_at_price) > toCents(p.price))
  if (isNew) list = list.filter((p) => p.is_new)

  const facets = {
    sizes: Array.from(new Set(list.flatMap((p) => (p.product_variants || []).filter((v) => v.stock > 0).map((v) => v.size))))
      .sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }))
      .map((value) => ({ value })),
    colors: Array.from(new Set(list.flatMap((p) => (p.product_variants || []).map((v) => v.color)))).map((value) => ({ value })),
    price: {
      min: list.length ? Math.floor(Math.min(...list.map((p) => Number(p.price)))) : 0,
      max: list.length ? Math.ceil(Math.max(...list.map((p) => Number(p.price)))) : 0
    }
  }

  const sorters = {
    'price-asc': (a, b) => toCents(a.price) - toCents(b.price),
    'price-desc': (a, b) => toCents(b.price) - toCents(a.price),
    newest: (a, b) => new Date(b.created_at) - new Date(a.created_at),
    popular: (a, b) => b.sold_count - a.sold_count,
    discount: (a, b) => {
      const d = (p) => (p.compare_at_price ? (Number(p.compare_at_price) - Number(p.price)) / Number(p.compare_at_price) : 0)
      return d(b) - d(a)
    },
    featured: (a, b) => Number(b.is_featured) - Number(a.is_featured) || b.sold_count - a.sold_count
  }
  list.sort(sorters[sort] || sorters.featured)

  const total = list.length
  const pageCount = Math.max(Math.ceil(total / limit), total ? 1 : 0)
  const start = (currentPage - 1) * limit
  const products = list.slice(start, start + limit).map((p) => p.card)

  res.json({ products, total, page: currentPage, per_page: limit, page_count: pageCount, facets })
}))

app.get('/api/products/:slug', asyncRoute(async (req, res) => {
  const { data, error } = await db.from('products').select(PRODUCT_SELECT).eq('slug', req.params.slug).eq('is_active', true).maybeSingle()
  if (error) throw httpError(500, error.message)
  if (!data) throw httpError(404, 'That piece is no longer available.')

  const base = card(data)
  const [reviewsRes, relatedRes] = await Promise.all([
    db.from('reviews').select('id, author_name, rating, title, body, created_at').eq('product_id', data.id).eq('is_published', true).order('created_at', { ascending: false }).limit(20),
    db.from('products').select(PRODUCT_SELECT).eq('category_id', data.category_id).eq('is_active', true).neq('id', data.id).limit(4)
  ])

  res.json({
    product: {
      ...base,
      description: data.description,
      details: data.details || [],
      variants: (data.product_variants || []).map((v) => ({ id: v.id, size: v.size, color: v.color, color_hex: v.color_hex, stock: v.stock })),
      stock: (data.product_variants || []).reduce((sum, v) => sum + v.stock, 0)
    },
    reviews: reviewsRes.data || [],
    related: (relatedRes.data || []).map(card)
  })
}))

app.get('/api/products/:slug/reviews', asyncRoute(async (req, res) => {
  const { data: product } = await db.from('products').select('id').eq('slug', req.params.slug).maybeSingle()
  if (!product) throw httpError(404, 'Product not found.')
  const { data, error } = await db.from('reviews').select('id, author_name, rating, title, body, created_at').eq('product_id', product.id).eq('is_published', true).order('created_at', { ascending: false })
  if (error) throw httpError(500, error.message)
  res.json({ reviews: data || [] })
}))

app.post('/api/products/:slug/reviews', asyncRoute(async (req, res) => {
  const user = await requireUser(req)
  const rating = Number(req.body?.rating)
  const body = String(req.body?.body || '').trim()
  const title = String(req.body?.title || '').trim()
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw httpError(400, 'Choose a rating from 1 to 5.')
  if (body.length < 10) throw httpError(400, 'Tell us a little more in your review.')

  const { data: product } = await db.from('products').select('id').eq('slug', req.params.slug).maybeSingle()
  if (!product) throw httpError(404, 'Product not found.')

  const { data: profile } = await db.from('profiles').select('full_name').eq('id', user.id).maybeSingle()
  const { data, error } = await db.from('reviews').insert({
    product_id: product.id,
    user_id: user.id,
    author_name: profile?.full_name || 'STYLEVA customer',
    rating,
    title: title.slice(0, 120),
    body: body.slice(0, 1200)
  }).select().maybeSingle()
  if (error) {
    if (String(error.message).includes('duplicate')) throw httpError(409, 'You have already reviewed this piece.')
    throw httpError(500, error.message)
  }
  res.status(201).json({ review: data })
}))

// ---------------------------------------------------------------------------
// Cart
// ---------------------------------------------------------------------------
async function priceItems(items) {
  if (!Array.isArray(items) || items.length === 0) throw httpError(400, 'Your bag is empty.')
  const ids = items.map((i) => i.variant_id).filter(Boolean)
  if (!ids.length) throw httpError(400, 'Your bag is empty.')

  const { data: variants, error } = await db.from('product_variants')
    .select('id, size, color, stock, product_id, products(id, slug, name, price, is_active, product_images(url, position))')
    .in('id', ids)
  if (error) throw httpError(500, error.message)

  const lines = []
  let subtotalCents = 0
  for (const item of items) {
    const variant = (variants || []).find((v) => v.id === item.variant_id)
    // A quantity that is not a whole number between 1 and 20 is a bad request, not
    // something to quietly rewrite: clamping it hid a 0 and a -2 and still created an order.
    const quantity = Number(item.quantity)
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      throw httpError(400, 'Each item needs a whole quantity between 1 and 20.')
    }
    if (!variant || !variant.products || !variant.products.is_active) {
      throw httpError(409, 'One of the pieces in your bag is no longer available. Please remove it and try again.')
    }
    if (variant.stock < quantity) {
      throw httpError(409, `${variant.products.name} (${variant.size}) only has ${variant.stock} left.`)
    }
    const image = (variant.products.product_images || []).sort((a, b) => a.position - b.position)[0]?.url || null
    const unitCents = toCents(variant.products.price)
    const lineTotalCents = unitCents * quantity
    subtotalCents += lineTotalCents
    lines.push({
      variant_id: variant.id,
      product_id: variant.products.id,
      slug: variant.products.slug,
      name: variant.products.name,
      size: variant.size,
      color: variant.color,
      unit_price: fromCents(unitCents),
      quantity,
      line_total: fromCents(lineTotalCents),
      image,
      stock: variant.stock
    })
  }
  const cfg = await storeSettings()
  const thresholdCents = toCents(cfg.free_shipping_threshold) || 0
  const feeCents = toCents(cfg.shipping_fee) || 0
  const shippingCents = thresholdCents > 0 && subtotalCents >= thresholdCents ? 0 : feeCents
  return {
    lines,
    subtotal: fromCents(subtotalCents),
    shipping: fromCents(shippingCents),
    total: fromCents(subtotalCents + shippingCents)
  }
}

app.post('/api/cart/validate', asyncRoute(async (req, res) => {
  const priced = await priceItems(req.body?.items)
  res.json(priced)
}))

app.get('/api/cart', asyncRoute(async (req, res) => {
  const user = await requireUser(req)
  const { data: cart } = await db.from('carts').select('id').eq('user_id', user.id).maybeSingle()
  if (!cart) return res.json({ items: [] })
  const { data, error } = await db.from('cart_items')
    .select('quantity, variant_id, product_id, product_variants(id, size, color, stock, products(slug, name, price, product_images(url, position)))')
    .eq('cart_id', cart.id)
  if (error) throw httpError(500, error.message)
  const items = (data || []).map((row) => {
    const v = row.product_variants
    const product = v?.products
    if (!product) return null
    return {
      variant_id: row.variant_id,
      product_id: row.product_id,
      slug: product.slug,
      name: product.name,
      size: v.size,
      color: v.color,
      price: Number(product.price),
      quantity: row.quantity,
      stock: v.stock,
      image: (product.product_images || []).sort((a, b) => a.position - b.position)[0]?.url || null
    }
  }).filter(Boolean)
  res.json({ items })
}))

app.put('/api/cart', asyncRoute(async (req, res) => {
  const user = await requireUser(req)
  const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 50) : []
  const { data: existing } = await db.from('carts').select('id').eq('user_id', user.id).maybeSingle()
  let cartId = existing?.id
  if (!cartId) {
    const { data, error } = await db.from('carts').insert({ user_id: user.id }).select('id').maybeSingle()
    if (error) throw httpError(500, error.message)
    cartId = data.id
  }
  await db.from('cart_items').delete().eq('cart_id', cartId)
  const rows = items.filter((i) => i.variant_id && i.quantity > 0).map((i) => ({ cart_id: cartId, variant_id: i.variant_id, product_id: i.product_id, quantity: Math.min(Math.max(parseInt(i.quantity, 10) || 1, 1), 20) }))
  if (rows.length) {
    const { error } = await db.from('cart_items').insert(rows)
    if (error) throw httpError(500, error.message)
  }
  res.json({ ok: true, count: rows.length })
}))

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------
// Placing an order. The prices are never taken from the request: place_order recalculates
// every line from the product table and checks stock inside the database, so a tampered
// cart cannot change what the customer is charged.
app.post('/api/orders', publicLimiter('orders', 20, 10 * 60 * 1000), asyncRoute(async (req, res) => {
  const user = await currentUser(req)
  const { email, phone, notes, shipping_address: address, items } = req.body || {}

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim())) throw httpError(400, 'A valid email address is required.')
  if (!phone || String(phone).trim().length < 6) throw httpError(400, 'A phone number is required.')
  if (!address || !address.full_name || !address.line1 || !address.city || !address.country) throw httpError(400, 'A complete shipping address is required.')

  const priced = await priceItems(items)

  const { data, error } = await db.rpc('place_order', {
    p_user: user?.id || null,
    p_email: String(email).trim(),
    p_phone: String(phone).trim(),
    p_address: address,
    p_notes: notes ? String(notes).slice(0, 500) : '',
    p_items: priced.lines.map((l) => ({ variant_id: l.variant_id, quantity: l.quantity }))
  })
  if (error) {
    const message = String(error.message || '')
    if (message.includes('insufficient_stock')) throw httpError(409, 'One of those pieces just sold out. Please review your bag.')
    if (message.includes('variant_not_found')) throw httpError(409, 'One of those pieces is no longer available.')
    throw httpError(500, message || 'Could not place your order.')
  }

  if (user?.id) await db.from('cart_items').delete().eq('cart_id', (await db.from('carts').select('id').eq('user_id', user.id).maybeSingle()).data?.id || '00000000-0000-0000-0000-000000000000')

  res.status(201).json({ order: data })
}))

app.get('/api/orders/:number', asyncRoute(async (req, res) => {
  const user = await requireUser(req)
  const { data, error } = await db.from('orders')
    .select('*, order_items(*)')
    .eq('order_number', req.params.number)
    .maybeSingle()
  if (error) throw httpError(500, error.message)
  if (!data) throw httpError(404, 'Order not found.')
  const { data: profile } = await db.from('profiles').select('is_admin').eq('id', user.id).maybeSingle()
  if (data.user_id !== user.id && !profile?.is_admin) throw httpError(403, 'That order belongs to another account.')
  res.json({ order: { ...data, items: data.order_items } })
}))

// ---------------------------------------------------------------------------
// Newsletter
// ---------------------------------------------------------------------------
app.post('/api/newsletter', publicLimiter('newsletter', 5, 60 * 60 * 1000), asyncRoute(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw httpError(400, 'Enter a valid email address.')
  const { error } = await db.from('newsletter_subscribers').insert({ email })
  if (error && !String(error.message).includes('duplicate')) throw httpError(500, error.message)
  res.json({ ok: true })
}))

// ---------------------------------------------------------------------------
// Admin (role checked server-side; UI lands in phase two)
// ---------------------------------------------------------------------------
app.get('/api/admin/summary', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const since = new Date(Date.now() - 13 * 86400000).toISOString()
  const [orders, products, customers, lowStock, recent, top] = await Promise.all([
    db.from('orders').select('id, total, status, created_at'),
    db.from('products').select('id', { count: 'exact' }),
    db.from('profiles').select('id', { count: 'exact' }),
    db.from('product_variants').select('id, sku, stock, size, color, products(name, slug)').lte('stock', 2).order('stock').limit(12),
    db.from('orders').select('id, order_number, email, total, status, created_at').order('created_at', { ascending: false }).limit(6),
    db.from('products').select('name, slug, sold_count, price').order('sold_count', { ascending: false }).limit(5)
  ])
  const all = orders.data || []
  const revenueCents = all.reduce((sum, o) => sum + toCents(o.total), 0)
  const paid = all.filter((o) => o.status !== 'cancelled')
  const revenueNetCents = paid.reduce((sum, o) => sum + toCents(o.total), 0)
  const days = []
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(Date.now() - i * 86400000)
    const key = d.toISOString().slice(0, 10)
    const dayOrders = all.filter((o) => String(o.created_at).slice(0, 10) === key)
    days.push({ date: key, orders: dayOrders.length, revenue: fromCents(dayOrders.reduce((s2, o) => s2 + toCents(o.total), 0)) })
  }
  const statusCounts = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((status) => ({ status, count: all.filter((o) => o.status === status).length }))
  res.json({
    orders: all.length,
    revenue: fromCents(revenueNetCents),
    revenue_all: fromCents(revenueCents),
    products: products.count || 0,
    customers: customers.count || 0,
    low_stock: lowStock.data || [],
    recent_orders: recent.data || [],
    top_products: top.data || [],
    series: days,
    status_counts: statusCounts,
    since
  })
}))

app.patch('/api/admin/orders/:id/status', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const status = String(req.body?.status || '')
  if (!['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].includes(status)) throw httpError(400, 'Unknown status.')
  const { data: before } = await db.from('orders').select('id, status').eq('id', req.params.id).maybeSingle()
  if (!before) throw httpError(404, 'Order not found.')
  const { data, error } = await db.from('orders').update({ status }).eq('id', req.params.id).select('id, order_number, status').maybeSingle()
  if (error) throw httpError(500, error.message)
  if (status === 'cancelled' && before.status !== 'cancelled') {
    const { data: items } = await db.from('order_items').select('variant_id, quantity').eq('order_id', req.params.id)
    for (const item of items || []) {
      if (!item.variant_id) continue
      const { data: variant } = await db.from('product_variants').select('stock').eq('id', item.variant_id).maybeSingle()
      if (variant) await db.from('product_variants').update({ stock: Number(variant.stock) + Number(item.quantity) }).eq('id', item.variant_id)
    }
  }
  res.json({ order: data })
}))

app.post('/api/admin/products', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const { name, category_id, price, description, compare_at_price: compareAt, images, variants } = req.body || {}
  if (!name || !category_id || !(Number(price) > 0)) throw httpError(400, 'Name, category and a price above zero are required.')
  const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  const { data, error } = await db.from('products').insert({
    slug, name, category_id, description: description || '',
    price: toDecimalString(toCents(price)), compare_at_price: compareAt ? toDecimalString(toCents(compareAt)) : null
  }).select('id, slug, name').maybeSingle()
  if (error) throw httpError(500, error.message)
  const urls = Array.isArray(images) ? images.map((u) => String(u)).filter(Boolean).slice(0, 8) : []
  if (urls.length) {
    const { error: imgError } = await db.from('product_images').insert(urls.map((url, position) => ({ product_id: data.id, url, position })))
    if (imgError) throw httpError(500, imgError.message)
  }
  const rows = Array.isArray(variants) ? variants.filter((v) => v && v.size && v.color).slice(0, 60) : []
  const clean = rows.length ? rows : [{ size: 'One size', color: 'Natural', stock: 10 }]
  const { error: varError } = await db.from('product_variants').insert(clean.map((v, i) => ({
    product_id: data.id,
    size: String(v.size).slice(0, 20),
    color: String(v.color).slice(0, 30),
    stock: Math.max(parseInt(v.stock, 10) || 0, 0),
    sku: `${slug.slice(0, 12)}-${i + 1}`.toUpperCase()
  })))
  if (varError) throw httpError(500, varError.message)
  res.status(201).json({ product: data })
}))

// ---------------------------------------------------------------------------
// Admin: session probe, catalogue management, image uploads
// ---------------------------------------------------------------------------
app.get('/api/admin/me', asyncRoute(async (req, res) => {
  const user = await requireAdmin(req)
  res.json({ admin: true, user: { id: user.id, email: user.email } })
}))

app.get('/api/admin/products', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const { q = '', status = 'all', page = '1', per_page = '20' } = req.query
  const limit = Math.min(Math.max(parseInt(per_page, 10) || 20, 1), 50)
  const currentPage = Math.max(parseInt(page, 10) || 1, 1)
  let query = db.from('products').select(PRODUCT_SELECT, { count: 'exact' }).order('created_at', { ascending: false })
  if (q) query = query.ilike('name', `%${String(q).trim()}%`)
  if (status === 'active') query = query.eq('is_active', true)
  if (status === 'hidden') query = query.eq('is_active', false)
  const start = (currentPage - 1) * limit
  const { data, error, count } = await query.range(start, start + limit - 1)
  if (error) throw httpError(500, error.message)
  const products = (data || []).map((p) => ({
    ...card(p),
    is_active: p.is_active,
    description: p.description || '',
    category_id: p.category_id,
    variant_count: (p.product_variants || []).length,
    stock_total: (p.product_variants || []).reduce((sum, v) => sum + Number(v.stock || 0), 0)
  }))
  res.json({ products, total: count || 0, page: currentPage, per_page: limit, page_count: Math.max(Math.ceil((count || 0) / limit), 1) })
}))

app.patch('/api/admin/products/:id', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const body = req.body || {}
  const patch = {}
  if (body.name !== undefined) {
    const name = String(body.name).trim()
    if (!name) throw httpError(400, 'A product name is required.')
    patch.name = name
    patch.slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  }
  if (body.category_id !== undefined) patch.category_id = body.category_id
  if (body.price !== undefined) {
    const price = Number(body.price)
    if (!(price > 0)) throw httpError(400, 'The price must be above zero.')
    patch.price = price
  }
  if (body.compare_at_price !== undefined) patch.compare_at_price = body.compare_at_price ? toDecimalString(toCents(body.compare_at_price)) : null
  if (body.description !== undefined) patch.description = String(body.description).slice(0, 4000)
  if (body.is_active !== undefined) patch.is_active = Boolean(body.is_active)
  if (body.is_featured !== undefined) patch.is_featured = Boolean(body.is_featured)
  if (body.is_new !== undefined) patch.is_new = Boolean(body.is_new)
  if (!Object.keys(patch).length && !Array.isArray(body.images)) throw httpError(400, 'Nothing to update.')
  // Images on their own are a valid update, so the product row is only touched when there
  // is something to change on it. An empty update made Supabase return no row and the API
  // answered "Product not found" for a product that exists.
  let data
  if (Object.keys(patch).length) {
    const { data: updated, error } = await db.from('products').update(patch).eq('id', req.params.id).select('id, slug, name').maybeSingle()
    if (error) throw httpError(500, error.message)
    data = updated
  } else {
    const { data: existing, error } = await db.from('products').select('id, slug, name').eq('id', req.params.id).maybeSingle()
    if (error) throw httpError(500, error.message)
    data = existing
  }
  if (!data) throw httpError(404, 'Product not found.')
  if (Array.isArray(body.images)) {
    const urls = body.images.map((u) => String(u)).filter(Boolean).slice(0, 8)
    await db.from('product_images').delete().eq('product_id', data.id)
    if (urls.length) {
      const rows = urls.map((url, position) => ({ product_id: data.id, url, position }))
      const { error: imgError } = await db.from('product_images').insert(rows)
      if (imgError) throw httpError(500, imgError.message)
    }
  }
  res.json({ product: data })
}))

app.delete('/api/admin/products/:id', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const { error } = await db.from('products').delete().eq('id', req.params.id)
  if (error) {
    const hidden = await db.from('products').update({ is_active: false }).eq('id', req.params.id).select('id').maybeSingle()
    if (hidden.error) throw httpError(500, hidden.error.message)
    return res.json({ archived: true, message: 'This product has orders against it, so it was hidden from the store instead of deleted.' })
  }
  res.json({ deleted: true })
}))

app.post('/api/admin/uploads', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const { data: dataUrl, filename } = req.body || {}
  if (!dataUrl || typeof dataUrl !== 'string') throw httpError(400, 'Choose an image to upload.')
  const match = /^data:(image\/(?:png|jpe?g|webp|avif));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim())
  if (!match) throw httpError(400, 'Only PNG, JPG, WEBP or AVIF images are supported.')
  const mime = match[1].toLowerCase()
  const buffer = Buffer.from(match[2], 'base64')
  if (!buffer.length) throw httpError(400, 'That image could not be read.')
  if (buffer.length > 5 * 1024 * 1024) throw httpError(413, 'Images must be 5 MB or smaller.')
  const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : mime.includes('avif') ? 'avif' : 'jpg'
  const base = String(filename || 'image').toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 40) || 'image'
  const path = `${base}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.${ext}`
  const { error } = await db.storage.from('product-images').upload(path, buffer, { contentType: mime, upsert: false })
  if (error) throw httpError(500, error.message)
  const { data: pub } = db.storage.from('product-images').getPublicUrl(path)
  res.status(201).json({ url: pub.publicUrl, path })
}))

// ---------------------------------------------------------------------------
// Admin: orders, customers, inventory, reviews, settings
// ---------------------------------------------------------------------------
app.get('/api/admin/orders', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const { q = '', status = 'all', page = '1', per_page = '20' } = req.query
  const limit = Math.min(Math.max(parseInt(per_page, 10) || 20, 1), 50)
  const currentPage = Math.max(parseInt(page, 10) || 1, 1)
  let query = db.from('orders').select('id, order_number, email, phone, total, subtotal, shipping, status, created_at, shipping_address, order_items(id, product_name, size, color, quantity, unit_price, line_total)', { count: 'exact' })
    .order('created_at', { ascending: false })
  if (status !== 'all') query = query.eq('status', status)
  if (q) {
    const term = likeTerm(q)
    if (term) query = query.or(`order_number.ilike.%${term}%,email.ilike.%${term}%`)
  }
  const start = (currentPage - 1) * limit
  const { data, error, count } = await query.range(start, start + limit - 1)
  if (error) throw httpError(500, error.message)
  res.json({
    orders: (data || []).map((o) => ({ ...o, items: o.order_items || [] })),
    total: count || 0, page: currentPage, per_page: limit,
    page_count: Math.max(Math.ceil((count || 0) / limit), 1)
  })
}))

app.get('/api/admin/customers', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const { q = '' } = req.query
  let query = db.from('profiles').select('id, full_name, email, phone, is_admin, created_at').order('created_at', { ascending: false }).limit(200)
  if (q) {
    const term = likeTerm(q)
    if (term) query = query.or(`email.ilike.%${term}%,full_name.ilike.%${term}%`)
  }
  const { data: profiles, error } = await query
  if (error) throw httpError(500, error.message)
  const list = profiles || []
  // Only the orders of the customers on this page are read. Adding up every customer's
  // total used to mean reading the whole orders table, which grew with the shop and
  // silently stopped at the row cap.
  const ids = list.map((p) => p.id).filter(Boolean)
  const emails = [...new Set(list.map((p) => String(p.email || '').toLowerCase()).filter(Boolean))]
  const cols = 'id, user_id, email, total, status, created_at, order_number'
  const [own, guest] = await Promise.all([
    ids.length ? db.from('orders').select(cols).in('user_id', ids) : Promise.resolve({ data: [] }),
    emails.length ? db.from('orders').select(cols).in('email', emails) : Promise.resolve({ data: [] })
  ])
  if (own.error) throw httpError(500, own.error.message)
  if (guest.error) throw httpError(500, guest.error.message)
  const seen = new Set()
  const orders = [...(own.data || []), ...(guest.data || [])].filter((o) => {
    if (seen.has(o.id)) return false
    seen.add(o.id)
    return true
  })
  res.json({ customers: summariseCustomers(list, orders) })
}))

app.patch('/api/admin/customers/:id', asyncRoute(async (req, res) => {
  const me = await requireAdmin(req)
  const { is_admin: isAdmin } = req.body || {}
  if (typeof isAdmin !== 'boolean') throw httpError(400, 'Nothing to update.')
  if (req.params.id === me.id && !isAdmin) throw httpError(400, 'You cannot remove your own admin access.')
  const { data, error } = await db.from('profiles').update({ is_admin: isAdmin }).eq('id', req.params.id).select('id, email, is_admin').maybeSingle()
  if (error) throw httpError(500, error.message)
  if (!data) throw httpError(404, 'Customer not found.')
  res.json({ customer: data })
}))

app.get('/api/admin/inventory', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const { q = '', low = '0', page = '1', per_page = '25' } = req.query
  const limit = Math.min(Math.max(parseInt(per_page, 10) || 25, 1), 50)
  const currentPage = Math.max(parseInt(page, 10) || 1, 1)
  let query = db.from('product_variants').select('id, sku, size, color, stock, products(name, slug, is_active)', { count: 'exact' }).order('stock', { ascending: true })
  if (low === '1') query = query.lte('stock', 2)
  if (q) {
    const term = likeTerm(q)
    if (term) query = query.or(`sku.ilike.%${term}%,size.ilike.%${term}%,color.ilike.%${term}%`)
  }
  const start = (currentPage - 1) * limit
  const { data, error, count } = await query.range(start, start + limit - 1)
  if (error) throw httpError(500, error.message)
  res.json({
    variants: (data || []).map((v) => ({ id: v.id, sku: v.sku, size: v.size, color: v.color, stock: v.stock, product_name: v.products?.name || '', product_slug: v.products?.slug || '', product_active: v.products?.is_active })),
    total: count || 0, page: currentPage, per_page: limit,
    page_count: Math.max(Math.ceil((count || 0) / limit), 1)
  })
}))

app.patch('/api/admin/inventory/:id', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const stock = parseInt(req.body?.stock, 10)
  if (!Number.isFinite(stock) || stock < 0) throw httpError(400, 'Stock must be zero or more.')
  const { data, error } = await db.from('product_variants').update({ stock }).eq('id', req.params.id).select('id, sku, stock').maybeSingle()
  if (error) throw httpError(500, error.message)
  if (!data) throw httpError(404, 'Variant not found.')
  res.json({ variant: data })
}))

app.get('/api/admin/reviews', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const { filter = 'all' } = req.query
  let query = db.from('reviews').select('id, rating, title, body, author_name, is_published, created_at, product_id, products(name, slug)').order('created_at', { ascending: false }).limit(100)
  if (filter === 'pending') query = query.eq('is_published', false)
  if (filter === 'published') query = query.eq('is_published', true)
  const { data, error } = await query
  if (error) throw httpError(500, error.message)
  res.json({ reviews: (data || []).map((r) => ({ ...r, product_name: r.products?.name || '', product_slug: r.products?.slug || '' })) })
}))

app.patch('/api/admin/reviews/:id', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const isPublished = Boolean(req.body?.is_published)
  const { data, error } = await db.from('reviews').update({ is_published: isPublished }).eq('id', req.params.id).select('id, is_published').maybeSingle()
  if (error) throw httpError(500, error.message)
  if (!data) throw httpError(404, 'Review not found.')
  res.json({ review: data })
}))

app.delete('/api/admin/reviews/:id', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const { error } = await db.from('reviews').delete().eq('id', req.params.id)
  if (error) throw httpError(500, error.message)
  res.json({ deleted: true })
}))

// ---------------------------------------------------------------------------
// Admin: categories
// ---------------------------------------------------------------------------
const slugify = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

async function uniqueCategorySlug(base, skipId = null) {
  const root = slugify(base) || 'category'
  let slug = root
  for (let i = 2; i < 50; i += 1) {
    let q = db.from('categories').select('id').eq('slug', slug).limit(1)
    if (skipId) q = q.neq('id', skipId)
    const { data, error } = await q
    if (error) throw httpError(500, error.message)
    if (!data || data.length === 0) return slug
    slug = `${root}-${i}`
  }
  return `${root}-${Date.now()}`
}

app.get('/api/admin/categories', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const [{ data: cats, error }, { data: prods, error: prodError }] = await Promise.all([
    db.from('categories').select('id, name, slug, position, created_at').order('position', { ascending: true }).order('name'),
    db.from('products').select('id, category_id')
  ])
  if (error) throw httpError(500, error.message)
  if (prodError) throw httpError(500, prodError.message)
  const counts = new Map()
  for (const row of prods || []) counts.set(row.category_id, (counts.get(row.category_id) || 0) + 1)
  res.json({
    categories: (cats || []).map((c) => ({ ...c, product_count: counts.get(c.id) || 0 })),
    uncategorised: counts.get(null) || 0
  })
}))

app.post('/api/admin/categories', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const name = String(req.body?.name || '').trim()
  if (name.length < 2) throw httpError(400, 'Give the category a name.')
  const { data: last } = await db.from('categories').select('position').order('position', { ascending: false }).limit(1)
  const position = ((last && last[0] && Number(last[0].position)) || 0) + 1
  const slug = await uniqueCategorySlug(req.body?.slug || name)
  const { data, error } = await db.from('categories')
    .insert({ name: name.slice(0, 60), slug, position })
    .select('id, name, slug, position').maybeSingle()
  if (error) throw httpError(500, error.message)
  res.status(201).json({ category: { ...data, product_count: 0 } })
}))

app.patch('/api/admin/categories/:id', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const body = req.body || {}
  const patch = {}
  if (body.name !== undefined) {
    const name = String(body.name).trim()
    if (name.length < 2) throw httpError(400, 'Give the category a name.')
    patch.name = name.slice(0, 60)
  }
  if (body.slug !== undefined && String(body.slug).trim()) patch.slug = await uniqueCategorySlug(body.slug, req.params.id)
  if (body.position !== undefined) patch.position = Math.max(parseInt(body.position, 10) || 0, 0)
  if (!Object.keys(patch).length) throw httpError(400, 'Nothing to update.')
  const { data, error } = await db.from('categories').update(patch).eq('id', req.params.id).select('id, name, slug, position').maybeSingle()
  if (error) throw httpError(500, error.message)
  if (!data) throw httpError(404, 'Category not found.')
  res.json({ category: data })
}))

app.delete('/api/admin/categories/:id', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const { count, error: countError } = await db.from('products').select('id', { count: 'exact', head: true }).eq('category_id', req.params.id)
  if (countError) throw httpError(500, countError.message)
  if (count) throw httpError(409, `${count} product${count === 1 ? '' : 's'} still sit in this category. Move them first.`)
  const { error } = await db.from('categories').delete().eq('id', req.params.id)
  if (error) throw httpError(500, error.message)
  res.json({ deleted: true })
}))

app.get('/api/admin/settings', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  res.json({ settings: await storeSettings() })
}))

app.put('/api/admin/settings', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const body = req.body || {}
  const patch = {}
  if (body.store_name !== undefined) {
    const name = String(body.store_name).trim()
    if (!name) throw httpError(400, 'The store needs a name.')
    patch.store_name = name.slice(0, 60)
  }
  if (body.logo_url !== undefined) patch.logo_url = body.logo_url ? String(body.logo_url) : null
  if (body.shipping_fee !== undefined) {
    const fee = Number(body.shipping_fee)
    if (!(fee >= 0)) throw httpError(400, 'The shipping fee must be zero or more.')
    patch.shipping_fee = fee
  }
  if (body.free_shipping_threshold !== undefined) {
    const threshold = Number(body.free_shipping_threshold)
    if (!(threshold >= 0)) throw httpError(400, 'The free shipping threshold must be zero or more.')
    patch.free_shipping_threshold = threshold
  }
  if (body.discount_percent !== undefined) {
    const pct = Number(body.discount_percent)
    if (!(pct >= 0 && pct <= 90)) throw httpError(400, 'The discount must be between 0 and 90 percent.')
    patch.discount_percent = pct
  }
  if (body.cod_enabled !== undefined) patch.cod_enabled = Boolean(body.cod_enabled)
  if (body.card_enabled !== undefined) patch.card_enabled = Boolean(body.card_enabled)
  if (body.announcement !== undefined) patch.announcement = String(body.announcement).slice(0, 120)
  if (body.support_email !== undefined) patch.support_email = String(body.support_email).slice(0, 120)
  if (!Object.keys(patch).length) throw httpError(400, 'Nothing to update.')
  patch.updated_at = new Date().toISOString()
  const { error } = await db.from('store_settings').update(patch).eq('id', 1)
  if (error) throw httpError(500, error.message)
  res.json({ settings: await storeSettings() })
}))

// ---------------------------------------------------------------------------
// Cleanup: removing a test or duplicate order, or a spam account. Admin only.
// ---------------------------------------------------------------------------
app.delete('/api/admin/orders/:id', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const { error: itemsError } = await db.from('order_items').delete().eq('order_id', req.params.id)
  if (itemsError) throw httpError(500, itemsError.message)
  const { data, error } = await db.from('orders').delete().eq('id', req.params.id).select('id, order_number').maybeSingle()
  if (error) throw httpError(500, error.message)
  if (!data) throw httpError(404, 'Order not found.')
  res.json({ deleted: data })
}))

app.delete('/api/admin/customers/:id', asyncRoute(async (req, res) => {
  const me = await requireAdmin(req)
  if (req.params.id === me.id) throw httpError(400, 'You cannot delete your own account here.')
  const { data: profile } = await db.from('profiles').select('id, is_admin').eq('id', req.params.id).maybeSingle()
  if (!profile) throw httpError(404, 'Customer not found.')
  if (profile.is_admin) throw httpError(400, 'Admin accounts cannot be deleted from the store.')
  // Order history is kept for the books; it is detached from the person instead.
  await db.from('orders').update({ user_id: null, email: 'deleted@invalid' }).eq('user_id', req.params.id)
  const { error } = await db.from('profiles').delete().eq('id', req.params.id)
  if (error) throw httpError(500, error.message)
  res.json({ deleted: req.params.id })
}))

// ---------------------------------------------------------------------------
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }))

app.use((err, req, res, next) => {
  // A body that is not valid JSON is the caller's mistake, not a server fault.
  // body-parser marks it with status 400 and type entity.parse.failed; check the type
  // string too, because the class identity can differ across module copies.
  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({ error: 'That request body is not valid JSON.' })
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'That request is too large.' })
  }
  const parseStatus = err.status || err.statusCode
  if (parseStatus === 400) {
    return res.status(400).json({ error: 'That request could not be read.' })
  }
  const status = err.status || 500
  if (status >= 500) console.error(err)
  // Only messages we raised ourselves reach the caller; anything else stays generic.
  const message = err.status ? err.message : 'Something went wrong on our side.'
  return res.status(status).json({ error: message })
})

module.exports = app
