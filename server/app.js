const express = require('express')
const cors = require('cors')
const { createClient } = require('@supabase/supabase-js')

const SUPABASE_URL = process.env.SUPABASE_URL
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const ANON_KEY = process.env.SUPABASE_ANON_KEY

const db = createClient(SUPABASE_URL, SERVICE_KEY || ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
})

const app = express()
app.disable('x-powered-by')
app.use(cors())
app.use('/api/admin/uploads', express.json({ limit: '6mb' }))
app.use(express.json({ limit: '200kb' }))

const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

function httpError(status, message) {
  const err = new Error(message)
  err.status = status
  return err
}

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

async function requireAdmin(req) {
  const user = await requireUser(req)
  const { data } = await db.from('profiles').select('is_admin').eq('id', user.id).maybeSingle()
  if (!data?.is_admin) throw httpError(403, 'Admin access required.')
  return user
}

const round = (n) => Math.round(Number(n) * 100) / 100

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
  if (min) list = list.filter((p) => Number(p.price) >= Number(min))
  if (max) list = list.filter((p) => Number(p.price) <= Number(max))
  if (sale) list = list.filter((p) => p.compare_at_price && Number(p.compare_at_price) > Number(p.price))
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
    'price-asc': (a, b) => Number(a.price) - Number(b.price),
    'price-desc': (a, b) => Number(b.price) - Number(a.price),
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
  let subtotal = 0
  for (const item of items) {
    const variant = (variants || []).find((v) => v.id === item.variant_id)
    const quantity = Math.max(1, Math.min(parseInt(item.quantity, 10) || 1, 20))
    if (!variant || !variant.products || !variant.products.is_active) {
      throw httpError(409, 'One of the pieces in your bag is no longer available. Please remove it and try again.')
    }
    if (variant.stock < quantity) {
      throw httpError(409, `${variant.products.name} (${variant.size}) only has ${variant.stock} left.`)
    }
    const image = (variant.products.product_images || []).sort((a, b) => a.position - b.position)[0]?.url || null
    const lineTotal = round(Number(variant.products.price) * quantity)
    subtotal += lineTotal
    lines.push({
      variant_id: variant.id,
      product_id: variant.products.id,
      slug: variant.products.slug,
      name: variant.products.name,
      size: variant.size,
      color: variant.color,
      unit_price: Number(variant.products.price),
      quantity,
      line_total: lineTotal,
      image,
      stock: variant.stock
    })
  }
  subtotal = round(subtotal)
  const shipping = subtotal >= 120 ? 0 : 9
  return { lines, subtotal, shipping, total: round(subtotal + shipping) }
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
app.post('/api/orders', asyncRoute(async (req, res) => {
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
app.post('/api/newsletter', asyncRoute(async (req, res) => {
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
  const revenue = all.reduce((sum, o) => sum + Number(o.total), 0)
  const paid = all.filter((o) => o.status !== 'cancelled')
  const revenueNet = paid.reduce((sum, o) => sum + Number(o.total), 0)
  const days = []
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(Date.now() - i * 86400000)
    const key = d.toISOString().slice(0, 10)
    const dayOrders = all.filter((o) => String(o.created_at).slice(0, 10) === key)
    days.push({ date: key, orders: dayOrders.length, revenue: round(dayOrders.reduce((s2, o) => s2 + Number(o.total), 0)) })
  }
  const statusCounts = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((status) => ({ status, count: all.filter((o) => o.status === status).length }))
  res.json({
    orders: all.length,
    revenue: round(revenueNet),
    revenue_all: round(revenue),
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
  const { data, error } = await db.from('orders').update({ status }).eq('id', req.params.id).select('id, order_number, status').maybeSingle()
  if (error) throw httpError(500, error.message)
  if (!data) throw httpError(404, 'Order not found.')
  res.json({ order: data })
}))

app.post('/api/admin/products', asyncRoute(async (req, res) => {
  await requireAdmin(req)
  const { name, category_id, price, description, compare_at_price: compareAt, images, variants } = req.body || {}
  if (!name || !category_id || !(Number(price) > 0)) throw httpError(400, 'Name, category and a price above zero are required.')
  const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  const { data, error } = await db.from('products').insert({
    slug, name, category_id, description: description || '',
    price: Number(price), compare_at_price: compareAt ? Number(compareAt) : null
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
  if (body.compare_at_price !== undefined) patch.compare_at_price = body.compare_at_price ? Number(body.compare_at_price) : null
  if (body.description !== undefined) patch.description = String(body.description).slice(0, 4000)
  if (body.is_active !== undefined) patch.is_active = Boolean(body.is_active)
  if (body.is_featured !== undefined) patch.is_featured = Boolean(body.is_featured)
  if (body.is_new !== undefined) patch.is_new = Boolean(body.is_new)
  if (!Object.keys(patch).length && !Array.isArray(body.images)) throw httpError(400, 'Nothing to update.')
  const { data, error } = await db.from('products').update(patch).eq('id', req.params.id).select('id, slug, name').maybeSingle()
  if (error) throw httpError(500, error.message)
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
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }))

app.use((err, req, res, next) => {
  const status = err.status || 500
  if (status >= 500) console.error(err)
  res.status(status).json({ error: err.message || 'Something went wrong.' })
})

module.exports = app
