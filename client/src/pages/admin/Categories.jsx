import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../../lib/adminApi'
import { Spinner } from '../../components/ui'

export default function AdminCategories() {
  const [rows, setRows] = useState([])
  const [uncategorised, setUncategorised] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState({ id: null, name: '' })

  const load = useCallback(() => {
    setLoading(true)
    adminApi.categories()
      .then((d) => { setRows(d.categories); setUncategorised(d.uncategorised || 0); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  async function create(e) {
    e.preventDefault()
    if (name.trim().length < 2) { setError('Give the category a name.'); return }
    setBusy(true)
    setNote('')
    try {
      await adminApi.createCategory({ name: name.trim() })
      setName('')
      setNote('Category added.')
      load()
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  async function saveName(row) {
    const next = editing.name.trim()
    if (next.length < 2) { setError('Give the category a name.'); return }
    try {
      await adminApi.updateCategory(row.id, { name: next })
      setEditing({ id: null, name: '' })
      setNote('Category renamed.')
      load()
    } catch (err) { setError(err.message) }
  }

  async function remove(row) {
    if (!window.confirm(`Delete "${row.name}"? This cannot be undone.`)) return
    setNote('')
    try {
      await adminApi.deleteCategory(row.id)
      setNote('Category deleted.')
      load()
    } catch (err) { setError(err.message) }
  }

  async function move(index, delta) {
    const target = rows[index + delta]
    const row = rows[index]
    if (!target) return
    try {
      await Promise.all([
        adminApi.updateCategory(row.id, { position: target.position }),
        adminApi.updateCategory(target.id, { position: row.position })
      ])
      load()
    } catch (err) { setError(err.message) }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Catalogue</p>
        <h1 className="mt-2 font-display text-4xl">Categories</h1>
        <p className="mt-1 text-sm text-smoke">{rows.length} categories{uncategorised ? ` · ${uncategorised} products with no category` : ''}</p>
      </header>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {note && <p className="rounded-xl border border-ink/10 bg-white px-4 py-3 text-sm text-smoke">{note}</p>}

      <form onSubmit={create} className="flex flex-wrap items-end gap-3 rounded-2xl border border-ink/10 bg-white p-5">
        <label className="block flex-1 min-w-[220px]">
          <span className="label">New category</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Knitwear" maxLength={60} />
        </label>
        <button type="submit" disabled={busy} className="btn-dark">{busy ? <Spinner className="h-4 w-4" /> : 'Add category'}</button>
      </form>

      {loading ? <div className="grid place-items-center py-20"><Spinner className="h-7 w-7" /></div> : (
        <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
          <div className="hidden grid-cols-[1fr_180px_120px_120px_150px] gap-4 border-b border-ink/10 px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-smoke sm:grid">
            <span>Name</span><span>Slug</span><span>Products</span><span>Order</span><span className="text-right">Actions</span>
          </div>
          {rows.length === 0 && <p className="px-5 py-14 text-center text-sm text-smoke">No categories yet.</p>}
          {rows.map((row, i) => (
            <div key={row.id} className="grid grid-cols-1 items-center gap-3 border-b border-ink/5 px-5 py-4 last:border-0 sm:grid-cols-[1fr_180px_120px_120px_150px] sm:gap-4">
              {editing.id === row.id ? (
                <div className="flex items-center gap-2">
                  <input className="input" value={editing.name} onChange={(e) => setEditing({ id: row.id, name: e.target.value })} maxLength={60} />
                  <button type="button" onClick={() => saveName(row)} className="text-[11px] uppercase tracking-[0.14em] underline-offset-4 hover:underline">Save</button>
                  <button type="button" onClick={() => setEditing({ id: null, name: '' })} className="text-[11px] uppercase tracking-[0.14em] text-smoke hover:text-ink">Cancel</button>
                </div>
              ) : (
                <span className="text-sm font-medium">{row.name}</span>
              )}
              <span className="text-xs text-smoke">/{row.slug}</span>
              <span className="text-sm tabular-nums">{row.product_count}</span>
              <span className="flex items-center gap-2 text-xs text-smoke">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="grid h-7 w-7 place-items-center rounded-full border border-ink/15 disabled:opacity-30" aria-label={`Move ${row.name} up`}>↑</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} className="grid h-7 w-7 place-items-center rounded-full border border-ink/15 disabled:opacity-30" aria-label={`Move ${row.name} down`}>↓</button>
              </span>
              <span className="flex gap-3 text-[11px] uppercase tracking-[0.14em] sm:justify-end">
                <button type="button" onClick={() => setEditing({ id: row.id, name: row.name })} className="underline-offset-4 hover:underline">Rename</button>
                <button type="button" onClick={() => remove(row)} className="text-smoke underline-offset-4 hover:text-red-600 hover:underline">Delete</button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
