import { supabase } from './supabase'

const BASE = import.meta.env.VITE_API_URL || '/api'

const toQuery = (params = {}) => {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') qs.set(k, String(v)) })
  return qs.toString()
}

async function adminRequest(path, { method = 'GET', body } = {}) {
  const { data } = await supabase.auth.getSession()
  const token = data?.session?.access_token
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined })
  let payload = null
  try { payload = await res.json() } catch { payload = null }
  if (!res.ok) {
    const err = new Error((payload && payload.error) || `Request failed (${res.status})`)
    err.status = res.status
    throw err
  }
  return payload
}

export const adminApi = {
  me: () => adminRequest('/admin/me'),
  summary: () => adminRequest('/admin/summary'),
  products: (params = {}) => {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') qs.set(k, String(v)) })
    return adminRequest(`/admin/products?${qs.toString()}`)
  },
  createProduct: (payload) => adminRequest('/admin/products', { method: 'POST', body: payload }),
  updateProduct: (id, payload) => adminRequest(`/admin/products/${id}`, { method: 'PATCH', body: payload }),
  deleteProduct: (id) => adminRequest(`/admin/products/${id}`, { method: 'DELETE' }),
  upload: (dataUrl, filename) => adminRequest('/admin/uploads', { method: 'POST', body: { data: dataUrl, filename } }),

  orders: (params = {}) => adminRequest(`/admin/orders?${toQuery(params)}`),
  setOrderStatus: (id, status) => adminRequest(`/admin/orders/${id}/status`, { method: 'PATCH', body: { status } }),
  customers: (params = {}) => adminRequest(`/admin/customers?${toQuery(params)}`),
  setCustomerAdmin: (id, isAdmin) => adminRequest(`/admin/customers/${id}`, { method: 'PATCH', body: { is_admin: isAdmin } }),
  inventory: (params = {}) => adminRequest(`/admin/inventory?${toQuery(params)}`),
  setStock: (id, stock) => adminRequest(`/admin/inventory/${id}`, { method: 'PATCH', body: { stock } }),
  reviews: (params = {}) => adminRequest(`/admin/reviews?${toQuery(params)}`),
  setReviewPublished: (id, isPublished) => adminRequest(`/admin/reviews/${id}`, { method: 'PATCH', body: { is_published: isPublished } }),
  deleteReview: (id) => adminRequest(`/admin/reviews/${id}`, { method: 'DELETE' }),
  categories: () => adminRequest('/admin/categories'),
  createCategory: (payload) => adminRequest('/admin/categories', { method: 'POST', body: payload }),
  updateCategory: (id, payload) => adminRequest(`/admin/categories/${id}`, { method: 'PATCH', body: payload }),
  deleteCategory: (id) => adminRequest(`/admin/categories/${id}`, { method: 'DELETE' }),
  settings: () => adminRequest('/admin/settings'),
  saveSettings: (payload) => adminRequest('/admin/settings', { method: 'PUT', body: payload })
}
