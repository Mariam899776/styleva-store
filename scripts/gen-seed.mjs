import { CATEGORIES, PRODUCTS, imagesFor } from './catalog.mjs'
import fs from 'fs'

const q = (s) => "'" + String(s).replace(/'/g, "''") + "'"
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-')

const REVIEW_TEXTS = [
  { name: 'Layla H.', rating: 5, title: 'Exactly as pictured', body: 'The fabric feels expensive and the fit is true to size. I have worn it three times in two weeks.' },
  { name: 'Omar S.', rating: 5, title: 'Worth it', body: 'Great quality for the price and it arrived faster than expected. Will order again.' },
  { name: 'Nour A.', rating: 4, title: 'Lovely, runs slightly big', body: 'Beautiful piece. I sized down and it is perfect. Colour is exactly like the photos.' },
  { name: 'Salma K.', rating: 5, title: 'My new favourite', body: 'So comfortable and it looks far more expensive than it is. The packaging was lovely too.' },
  { name: 'Youssef M.', rating: 4, title: 'Good buy', body: 'Solid quality, clean stitching. Took a couple of days longer than promised but worth the wait.' }
]

const out = ['-- STYLEVA seed data', 'begin;']
;['reviews', 'order_items', 'orders', 'cart_items', 'carts', 'wishlists', 'product_variants', 'product_images', 'products', 'categories'].forEach((t) => out.push('delete from public.' + t + ';'))

CATEGORIES.forEach((c) => {
  const parentId = c.parent ? '(select id from public.categories where slug = ' + q(c.parent) + ')' : 'null'
  out.push('insert into public.categories (slug, name, parent_id, position) values (' + q(c.slug) + ', ' + q(c.name) + ', ' + parentId + ', ' + c.position + ');')
})

const catId = (slug) => '(select id from public.categories where slug = ' + q(slug) + ')'
const variantRows = []
const reviewRows = []
let vi = 0

PRODUCTS.forEach((p, i) => {
  const images = imagesFor(p, i)
  const createdAt = new Date(Date.now() - i * 8 * 36e5).toISOString()
  out.push('insert into public.products (slug, name, description, details, category_id, price, compare_at_price, is_featured, is_new, sold_count, created_at) values (' +
    q(p.slug) + ', ' + q(p.name) + ', ' + q(p.desc) + ', ' + q(JSON.stringify(p.details)) + '::jsonb, ' + catId(p.cat) + ', ' + p.price + ', ' + (p.compare == null ? 'null' : p.compare) + ', ' + p.featured + ', ' + p.fresh + ', ' + p.sold + ', ' + q(createdAt) + ');')
  images.forEach((url, idx) => {
    out.push('insert into public.product_images (product_id, url, alt, position) values ((select id from public.products where slug = ' + q(p.slug) + '), ' + q(url) + ', ' + q(p.name) + ', ' + idx + ');')
  })
  p.colors.forEach((color) => {
    p.sizes.forEach((size, si) => {
      vi += 1
      const stock = (vi * 7 + si * 3) % 19
      const sku = 'SV-' + String(i + 1).padStart(2, '0') + '-' + slugify(color.name).toUpperCase().replace(/-/g, '').slice(0, 5) + '-' + String(size).toUpperCase()
      variantRows.push('insert into public.product_variants (product_id, size, color, color_hex, sku, stock) values ((select id from public.products where slug = ' + q(p.slug) + '), ' + q(size) + ', ' + q(color.name) + ', ' + q(color.hex) + ', ' + q(sku) + ', ' + stock + ');')
    })
  })
  const reviewCount = p.sold > 300 ? 3 : p.sold > 180 ? 2 : 1
  for (let r = 0; r < reviewCount; r += 1) {
    const rev = REVIEW_TEXTS[(i + r) % REVIEW_TEXTS.length]
    reviewRows.push('insert into public.reviews (product_id, user_id, author_name, rating, title, body) values ((select id from public.products where slug = ' + q(p.slug) + '), null, ' + q(rev.name) + ', ' + rev.rating + ', ' + q(rev.title) + ', ' + q(rev.body) + ');')
  }
})

out.push(...variantRows)
out.push(...reviewRows)
out.push('commit;')
const text = out.join('\n') + '\n'
fs.writeFileSync('/downloads/styleva-seed.sql', text)
fs.writeFileSync('db/seed.sql', text)
console.log('lines', out.length, 'variants', variantRows.length, 'reviews', reviewRows.length)
