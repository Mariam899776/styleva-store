const BASE = import.meta.env.VITE_API_URL || '/api'

async function request(path, { method = 'GET', body, token, signal } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal
  })
  let data = null
  try { data = await res.json() } catch { data = null }
  if (!res.ok) {
    const err = new Error((data && data.error) || `Request failed (${res.status})`)
    err.status = res.status
    err.details = data && data.details
    throw err
  }
  return data
}

export const api = {
  categories: () => request('/categories'),
  products: (params = {}) => {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return
      qs.set(k, Array.isArray(v) ? v.join(',') : String(v))
    })
    return request(`/products?${qs.toString()}`)
  },
  product: (slug) => request(`/products/${encodeURIComponent(slug)}`),
  validateCart: (items) => request('/cart/validate', { method: 'POST', body: { items } }),
  createOrder: (payload, token) => request('/orders', { method: 'POST', body: payload, token }),
  order: (number, token) => request(`/orders/${encodeURIComponent(number)}`, { token }),
  newsletter: (email) => request('/newsletter', { method: 'POST', body: { email } }),
  reviews: (slug) => request(`/products/${encodeURIComponent(slug)}/reviews`),
  addReview: (slug, payload, token) => request(`/products/${encodeURIComponent(slug)}/reviews`, { method: 'POST', body: payload, token })
}
