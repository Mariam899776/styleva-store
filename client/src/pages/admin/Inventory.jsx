import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../../lib/adminApi'
import { Spinner } from '../../components/ui'

export default function AdminInventory() {
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, page_count: 1 })
  const [q, setQ] = useState('')
  const [low, setLow] = useState('0')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [draft, setDraft] = useState({})

  const load = useCallback(() => {
    setLoading(true)
    adminApi.inventory({ q, low, page })
      .then((d) => { setRows(d.variants); setMeta({ total: d.total, page: d.page, page_count: d.page_count }); setDraft({}); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [q, low, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { if (!notice) return undefined; const t = setTimeout(() => setNotice(''), 3000); return () => clearTimeout(t) }, [notice])

  async function save(variant) {
    const value = draft[variant.id] ?? variant.stock
    try {
      await adminApi.setStock(variant.id, Number(value))
      setNotice(`Stock for ${variant.sku} set to ${value}.`)
      load()
    } catch (e) { setError(e.message) }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Stock</p>
        <h1 className="mt-2 font-display text-4xl">Inventory</h1>
        <p className="mt-1 text-sm text-smoke">{meta.total} variants</p>
      </header>
      {notice && <p className="rounded-xl border border-ink/10 bg-white px-4 py-3 text-sm">{notice}</p>}
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="SKU, size or colour" className="input max-w-xs" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={low === '1'} onChange={(e) => { setLow(e.target.checked ? '1' : '0'); setPage(1) }} />
          Low stock only
        </label>
      </div>
      <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
        {loading ? <div className="grid place-items-center py-20"><Spinner className="h-7 w-7" /></div> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-left text-[10px] uppercase tracking-[0.18em] text-smoke">
                <th className="px-4 py-3">Product</th><th className="px-4 py-3">SKU</th><th className="px-4 py-3">Size / colour</th>
                <th className="px-4 py-3 text-right">Stock</th><th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((v) => (
                <tr key={v.id} className="border-b border-ink/5 last:border-0">
                  <td className="px-4 py-3">
                    {v.product_name}
                    {!v.product_active && <span className="ml-2 text-[10px] uppercase tracking-[0.14em] text-smoke">hidden</span>}
                  </td>
                  <td className="px-4 py-3 text-xs text-smoke">{v.sku}</td>
                  <td className="px-4 py-3 text-smoke">{v.size} / {v.color}</td>
                  <td className={`px-4 py-3 text-right tabular-nums ${v.stock < 1 ? 'text-red-600' : ''}`}>{v.stock}</td>
                  <td className="px-4 py-3 text-right">
                    <input
                      type="number" min="0"
                      value={draft[v.id] ?? v.stock}
                      onChange={(e) => setDraft((d) => ({ ...d, [v.id]: e.target.value }))}
                      className="w-20 rounded-lg border border-ink/15 px-2 py-1 text-right text-sm"
                    />
                    <button type="button" onClick={() => save(v)} className="ml-2 text-[11px] uppercase tracking-[0.14em] underline-offset-4 hover:underline">Save</button>
                  </td>
                </tr>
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
