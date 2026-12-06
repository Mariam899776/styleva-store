import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'

const CartContext = createContext(null)
const STORAGE_KEY = 'styleva_cart_v1'

function readLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((i) => i && i.variantId && i.quantity > 0) : []
  } catch { return [] }
}

export function CartProvider({ children }) {
  const { session } = useAuth()
  const toast = useToast()
  const [items, setItems] = useState(readLocal)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const lastPushed = useRef('')

  // Persist to localStorage on every change (guests and signed-in alike).
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)) } catch { /* ignore quota */ }
  }, [items])

  // One reconciliation when a user signs in: server cart wins if it has items,
  // otherwise the guest cart is pushed up so it follows them across devices.
  useEffect(() => {
    if (!session?.access_token) return
    let alive = true
    const run = async () => {
      try {
        const res = await fetch('/api/cart', { headers: { Authorization: `Bearer ${session.access_token}` } })
        if (!res.ok) return
        const data = await res.json()
        if (!alive) return
        if (data.items?.length) {
          setItems(data.items.map((i) => ({
            variantId: i.variant_id, productId: i.product_id, slug: i.slug, name: i.name,
            image: i.image, size: i.size, color: i.color, price: Number(i.price),
            quantity: i.quantity, stock: i.stock
          })))
        }
      } catch { /* offline: keep local cart */ }
    }
    run()
    return () => { alive = false }
  }, [session?.access_token])

  // Write-through mirror for signed-in customers (best effort, debounced).
  useEffect(() => {
    if (!session?.access_token) return
    const payload = JSON.stringify(items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })))
    if (payload === lastPushed.current) return
    const timer = setTimeout(async () => {
      lastPushed.current = payload
      try {
        await fetch('/api/cart', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ items: items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })) })
        })
      } catch { /* ignore */ }
    }, 700)
    return () => clearTimeout(timer)
  }, [items, session?.access_token])

  const add = useCallback((line, quantity = 1) => {
    setItems((current) => {
      const existing = current.find((i) => i.variantId === line.variantId)
      const cap = line.stock ?? existing?.stock ?? 10
      if (existing) {
        const nextQty = Math.min(existing.quantity + quantity, cap)
        if (nextQty === existing.quantity) toast.info('That is all we have in stock for this size.')
        return current.map((i) => (i.variantId === line.variantId ? { ...i, quantity: nextQty } : i))
      }
      if (cap < 1) { toast.error('This size is out of stock.'); return current }
      return [...current, { ...line, quantity: Math.min(quantity, cap) }]
    })
    setDrawerOpen(true)
  }, [toast])

  const setQty = useCallback((variantId, quantity) => {
    setItems((current) => current.map((i) => {
      if (i.variantId !== variantId) return i
      const cap = i.stock ?? 10
      const q = Math.max(1, Math.min(quantity, cap))
      return { ...i, quantity: q }
    }))
  }, [])

  const remove = useCallback((variantId) => {
    setItems((current) => current.filter((i) => i.variantId !== variantId))
    toast.info('Removed from your bag.')
  }, [toast])

  const clear = useCallback(() => setItems([]), [])

  const count = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items])
  const subtotal = useMemo(() => items.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0), [items])

  const value = useMemo(() => ({
    items, add, setQty, remove, clear, count, subtotal, busy, setBusy,
    drawerOpen, openDrawer: () => setDrawerOpen(true), closeDrawer: () => setDrawerOpen(false)
  }), [items, add, setQty, remove, clear, count, subtotal, busy, drawerOpen])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
