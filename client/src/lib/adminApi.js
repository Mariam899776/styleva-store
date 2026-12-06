import { supabase } from './supabase'

const BASE = import.meta.env.VITE_API_URL || '/api'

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
  upload: (dataUrl, filename) => adminRequest('/admin/uploads', { method: 'POST', body: { data: dataUrl, filename } })
}
