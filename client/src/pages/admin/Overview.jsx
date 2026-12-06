import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi } from '../../lib/adminApi'
import { Spinner } from '../../components/ui'

const money = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const dayLabel = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

function Stat({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-6">
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-smoke">{label}</p>
      <p className="mt-3 font-display text-3xl tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-smoke">{hint}</p>}
    </div>
  )
}

export default function AdminOverview() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    adminApi.summary()
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message))
    return () => { alive = false }
  }, [])

  if (error) return <p className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</p>
  if (!data) return <div className="grid place-items-center py-24"><Spinner className="h-8 w-8" /></div>

  const peak = Math.max(...data.series.map((d) => d.revenue), 1)

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="mt-2 font-display text-4xl">The store at a glance</h1>
        </div>
        <Link to="/admin/products" className="btn-dark">Manage products</Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Revenue" value={money(data.revenue)} hint={`${data.orders} orders, cancellations excluded`} />
        <Stat label="Orders" value={data.orders} hint={data.status_counts.map((s) => `${s.count} ${s.status}`).join(' · ')} />
        <Stat label="Products" value={data.products} hint="in the catalogue" />
        <Stat label="Customers" value={data.customers} hint="registered accounts" />
      </div>

      <section className="rounded-2xl border border-ink/10 bg-white p-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-smoke">Last 14 days</p>
            <h2 className="mt-1 font-display text-2xl">Revenue</h2>
          </div>
          <p className="text-sm text-smoke">Total {money(data.series.reduce((s, d) => s + d.revenue, 0))}</p>
        </div>
        <div className="mt-6 flex h-44 items-end gap-2">
          {data.series.map((d) => (
            <div key={d.date} className="group flex flex-1 flex-col items-center justify-end gap-2">
              <span className="text-[10px] text-smoke opacity-0 transition group-hover:opacity-100">{money(d.revenue)}</span>
              <div
                className="w-full rounded-t-md bg-blush transition-all duration-500 group-hover:bg-ink"
                style={{ height: `${Math.max((d.revenue / peak) * 100, d.revenue > 0 ? 6 : 2)}%` }}
                title={`${dayLabel(d.date)}: ${money(d.revenue)} · ${d.orders} orders`}
              />
              <span className="text-[9px] uppercase tracking-[0.1em] text-smoke">{dayLabel(d.date)}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-ink/10 bg-white p-6">
          <h2 className="font-display text-2xl">Recent orders</h2>
          {data.recent_orders.length === 0 ? (
            <p className="mt-4 text-sm text-smoke">No orders yet.</p>
          ) : (
            <table className="mt-4 w-full text-sm">
              <tbody>
                {data.recent_orders.map((o) => (
                  <tr key={o.id} className="border-t border-ink/5">
                    <td className="py-2.5 font-medium">{o.order_number}</td>
                    <td className="py-2.5 text-smoke">{o.email}</td>
                    <td className="py-2.5 text-right tabular-nums">{money(o.total)}</td>
                    <td className="py-2.5 pl-4 text-right text-[10px] uppercase tracking-[0.14em] text-smoke">{o.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="rounded-2xl border border-ink/10 bg-white p-6">
          <h2 className="font-display text-2xl">Low stock</h2>
          {data.low_stock.length === 0 ? (
            <p className="mt-4 text-sm text-smoke">Every variant is above the alert level.</p>
          ) : (
            <ul className="mt-4 space-y-2 text-sm">
              {data.low_stock.map((v) => (
                <li key={v.id} className="flex items-center justify-between border-t border-ink/5 py-2.5">
                  <span>{v.products?.name || v.sku}<span className="text-smoke"> · {v.size} / {v.color}</span></span>
                  <span className={`tabular-nums ${v.stock < 1 ? 'text-red-600' : 'text-ink'}`}>{v.stock} left</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-ink/10 bg-white p-6">
        <h2 className="font-display text-2xl">Best sellers</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {data.top_products.map((p) => (
            <li key={p.slug} className="flex items-center justify-between rounded-xl bg-cream px-4 py-3 text-sm">
              <span>{p.name}</span>
              <span className="text-smoke tabular-nums">{p.sold_count} sold · {money(p.price)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
