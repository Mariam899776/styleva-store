const { toCents, fromCents } = require('./money.js')

// PostgREST reads ( ) , " \ * % _ as filter syntax, so a search box containing one of
// them used to break the query and return a 500. They are dropped here and the rest of
// the words are still matched.
function likeTerm(q) {
  return String(q || '')
    .replace(/[(),"\\*%_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// One summary row per profile from the orders that belong to them. The orders passed in
// are the ones fetched for these customers, never the whole orders table.
function summariseCustomers(profiles, orders) {
  const byUser = new Map()
  const byEmail = new Map()
  for (const o of orders || []) {
    if (o.user_id) {
      if (!byUser.has(o.user_id)) byUser.set(o.user_id, [])
      byUser.get(o.user_id).push(o)
    }
    const email = String(o.email || '').toLowerCase()
    if (email) {
      if (!byEmail.has(email)) byEmail.set(email, [])
      byEmail.get(email).push(o)
    }
  }
  return (profiles || []).map((p) => {
    const own = (byUser.get(p.id) || byEmail.get(String(p.email || '').toLowerCase()) || [])
      .slice()
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    const spentCents = own
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + toCents(o.total), 0)
    return {
      ...p,
      order_count: own.length,
      spent: fromCents(spentCents),
      last_order: own[0] ? { order_number: own[0].order_number, created_at: own[0].created_at, total: own[0].total, status: own[0].status } : null,
      orders: own.slice(0, 10).map((o) => ({ id: o.id, order_number: o.order_number, total: o.total, status: o.status, created_at: o.created_at }))
    }
  })
}

module.exports = { likeTerm, summariseCustomers }
