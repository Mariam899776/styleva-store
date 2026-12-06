import { Fragment, useCallback, useEffect, useState } from 'react'
import { adminApi } from '../../lib/adminApi'
import { Spinner } from '../../components/ui'

const money = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']

export default function AdminOrders() {
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, page_count: 1 })
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    adminApi.orders({ q, status, page })
      .then((d) => { setRows(d.orders); setMeta({ total: d.total, page: d.page, page_count: d.page_count }); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [q, status, page])

  useEffect(() => { load() }, [load])

  async function changeStatus(order, next) {
    try {
      await adminApi.setOrderStatus(order.id, next)
      load()
    } catch (e) { setError(e.message) }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Operations</p>
        <h1 className="mt-2 font-display text-4xl">Orders</h1>
        <p className="mt-1 text-sm text-smoke">{meta.total} orders</p>
      </header>
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Order number or email" className="input max-w-xs" />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} className="input max-w-[180px]">
          <option value="all">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
        {loading ? <div className="grid place-items-center py-20"><Spinner className="h-7 w-7" /></div>
          : rows.length === 0 ? <p className="px-6 py-16 text-center text-sm text-smoke">No orders yet.</p>
          : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-left text-[10px] uppercase tracking-[0.18em] text-smoke">
                  <th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Placed</th>
                  <th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <Fragment key={o.id}>
                    <tr className="border-b border-ink/5">
                      <td className="px-4 py-3 font-medium">{o.order_number}</td>
                      <td className="px-4 py-3 text-smoke">{o.email}</td>
                      <td className="px-4 py-3 text-smoke">{new Date(o.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{money(o.total)}</td>
                      <td className="px-4 py-3">
                        <select value={o.status} onChange={(e) => changeStatus(o, e.target.value)} className="rounded-lg border border-ink/15 bg-white px-2 py-1 text-xs">
                          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => setOpen(open === o.id ? null : o.id)} className="text-[11px] uppercase tracking-[0.14em] underline-offset-4 hover:underline">
                          {open === o.id ? 'Hide' : 'Open'}
                        </button>
                      </td>
                    </tr>
                    {open === o.id && (
                      <tr className="border-b border-ink/5 bg-cream/60">
                        <td colSpan={6} className="px-4 py-4">
                          <div className="grid gap-6 sm:grid-cols-2">
                            <div>
                              <p className="label">Items</p>
                              <ul className="space-y-1 text-sm">
                                {o.items.map((i) => (
                                  <li key={i.id} className="flex justify-between gap-3">
                                    <span>{i.product_name} <span className="text-smoke">· {i.size} / {i.color} × {i.quantity}</span></span>
                                    <span className="tabular-nums">{money(i.line_total)}</span>
                                  </li>
                                ))}
                              </ul>
                              <p className="mt-3 text-sm text-smoke">Subtotal {money(o.subtotal)} · Shipping {money(o.shipping)} · <span className="text-ink">Total {money(o.total)}</span></p>
                              <p className="mt-1 text-xs text-smoke">Payment: cash on delivery</p>
                            </div>
                            <div>
                              <p className="label">Ship to</p>
                              <p className="text-sm">{o.shipping_address?.full_name}<br />{o.shipping_address?.line1}{o.shipping_address?.line2 ? `, ${o.shipping_address.line2}` : ''}<br />{o.shipping_address?.city}, {o.shipping_address?.state} {o.shipping_address?.postal_code}<br />{o.shipping_address?.country}</p>
                              <p className="mt-2 text-sm text-smoke">{o.phone}</p>
                              {o.status !== 'cancelled' && (
                                <button type="button" onClick={() => changeStatus(o, 'cancelled')} className="mt-4 rounded-full border border-red-200 px-4 py-2 text-[11px] uppercase tracking-[0.14em] text-red-600 hover:bg-red-50">
                                  Cancel and restock
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          )}
      </div>
      {meta.page_count > 1 && (
        <div className="flex items-center justify-between text-sm">
          <button type="button" className="btn-light" disabled={meta.page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span className="text-smoke">Page {meta.page} of {meta.page_count}</span>
          <button type="button" className="btn-light" disabled={meta.page >= meta.page_count} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}
    </div>
  )
}
