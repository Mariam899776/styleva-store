import { useEffect, useState } from 'react'
import { api } from './api'

let cache = null
let inflight = null

export function useCategories() {
  const [categories, setCategories] = useState(cache || [])
  const [loading, setLoading] = useState(!cache)

  useEffect(() => {
    if (cache) return
    if (!inflight) {
      inflight = api.categories()
        .then((data) => { cache = data.categories || []; return cache })
        .catch(() => [])
        .finally(() => { inflight = null })
    }
    let alive = true
    inflight.then((list) => { if (alive) { setCategories(list); setLoading(false) } })
    return () => { alive = false }
  }, [])

  return { categories, loading }
}
