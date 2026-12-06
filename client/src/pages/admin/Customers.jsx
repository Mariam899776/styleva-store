import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../../lib/adminApi'
import { Spinner } from '../../components/ui'

const money = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function AdminCustomers() {
  const [rows, setRows] = useState([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    adminApi.customers({ q })
      .then((d) => { setRows(d.customers); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [q])

  useEffect(() => { load() }, [load])

  async function toggleAdmin(customer) {
    try {
      await adminApi.setCustomerAdmin(customer.id, !customer.is_admin)
      load()
    } catch (e) { setError(e.message) }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">People</p>
        <h1 className="mt-2 font-display text-4xl">Customers</h1>
        <p className="mt-1 text-sm text-smoke">{rows.length} accounts</p>
      </header>
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or email" className="input max-w-xs" />
      <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
        {loading ? <div className="grid place-items-center py-20"><Spinner className="h-7 w-7" /></div>
          : rows.length === 0 ? <p className="px-6 py-16 text-center text-sm text-smoke">No customers yet.</p>
          : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-left text-[10px] uppercase tracking-[0.18em] text-smoke">
                  <th className="px-4 py-3">Customer</th><th className="px-4 py-3 text-right">Orders</th>
                  <th className="px-4 py-3 text-right">Spent</th><th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Access</th><th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className="border-b border-ink/5 last:border-0">
                    <td className="px-4 py-3">
                      <p className="font-medium">{c.full_name || 'No name'}</p>
                      <p className="text-xs text-smoke">{c.email}</p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.order_count}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{money(c.spent)}</td>
                    <td className="px-4 py-3 text-smoke">{new Date(c.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => toggleAdmin(c)} className={`rounded-full px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] ${c.is_admin ? 'bg-ink text-white' : 'bg-mist text-smoke'}`}>
                        {c.is_admin ? 'Admin' : 'Customer'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => setOpen(open === c.id ? null : c.id)} className="text-[11px] uppercase tracking-[0.14em] underline-offset-4 hover:underline">
                        {open === c.id ? 'Hide' : 'History'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </div>
      {open && (() => {
        const c = rows.find((r) => r.id === open)
        if (!c) return null
        return (
          <section className="rounded-2xl border border-ink/10 bg-white p-6">
            <h2 className="font-display text-2xl">{c.full_name || c.email}</h2>
            <p className="text-sm text-smoke">{c.email}{c.phone ? ` · ${c.phone}` : ''}</p>
            {c.orders.length === 0 ? <p className="mt-4 text-sm text-smoke">No orders on this account yet.</p> : (
              <table className="mt-4 w-full text-sm">
                <tbody>
                  {c.orders.map((o) => (
                    <tr key={o.id} className="border-t border-ink/5">
                      <td className="py-2.5">{o.order_number}</td>
                      <td className="py-2.5 text-smoke">{new Date(o.created_at).toLocaleDateString('en-GB')}</td>
                      <td className="py-2.5 text-right tabular-nums">{money(o.total)}</td>
                      <td className="py-2.5 pl-4 text-right text-[10px] uppercase tracking-[0.14em] text-smoke">{o.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )
      })()}
    </div>
  )
}
