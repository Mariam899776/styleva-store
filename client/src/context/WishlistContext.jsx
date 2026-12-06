import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'

const WishlistContext = createContext(null)
const KEY = 'styleva_wishlist_v1'

export function WishlistProvider({ children }) {
  const { user } = useAuth()
  const toast = useToast()
  const [ids, setIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] }
  })

  useEffect(() => {
    if (!user) return
    let alive = true
    supabase.from('wishlists').select('product_id').then(({ data }) => {
      if (alive && data) setIds(data.map((r) => r.product_id))
    })
    return () => { alive = false }
  }, [user])

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(ids)) } catch { /* ignore */ }
  }, [ids])

  const toggle = useCallback(async (productId) => {
    const saved = ids.includes(productId)
    setIds((current) => (saved ? current.filter((id) => id !== productId) : [...current, productId]))
    if (!user) {
      toast.info(saved ? 'Removed from wishlist.' : 'Saved to wishlist.')
      return
    }
    if (saved) {
      const { error } = await supabase.from('wishlists').delete().eq('user_id', user.id).eq('product_id', productId)
      if (error) toast.error('Could not update your wishlist.')
      else toast.info('Removed from wishlist.')
    } else {
      const { error } = await supabase.from('wishlists').insert({ user_id: user.id, product_id: productId })
      if (error) toast.error('Could not update your wishlist.')
      else toast.success('Saved to wishlist.')
    }
  }, [ids, user, toast])

  const value = useMemo(() => ({ ids, toggle, has: (id) => ids.includes(id) }), [ids, toggle])
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export function useWishlist() {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider')
  return ctx
}
