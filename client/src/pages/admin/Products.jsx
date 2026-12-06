import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { adminApi } from '../../lib/adminApi'
import { api } from '../../lib/api'
import { Spinner } from '../../components/ui'

const money = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const emptyForm = {
  name: '', category_id: '', price: '', compare_at_price: '', description: '',
  is_active: true, is_featured: false, is_new: false, images: [], variants: [{ size: 'One size', color: 'Natural', stock: 10 }]
}

function compress(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read that file.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('That file is not an image.'))
      img.onload = () => {
        const max = 1200
        const scale = Math.min(1, max / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.86))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

export default function AdminProducts() {
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, page_count: 1 })
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [categories, setCategories] = useState([])
  const [editor, setEditor] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  const load = useCallback(() => {
    setLoading(true)
    adminApi.products({ q, status, page, per_page: 20 })
      .then((d) => { setRows(d.products); setMeta({ total: d.total, page: d.page, page_count: d.page_count }); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [q, status, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { api.categories().then((d) => setCategories(d.categories || [])).catch(() => {}) }, [])
  useEffect(() => { if (!notice) return undefined; const t = setTimeout(() => setNotice(''), 4000); return () => clearTimeout(t) }, [notice])

  const flatCategories = useMemo(() => {
    const parents = categories.filter((c) => !c.parent_id)
    return parents.flatMap((p) => [p, ...categories.filter((c) => c.parent_id === p.id)])
  }, [categories])

  function openCreate() {
    setEditor({ mode: 'create' })
    setForm({ ...emptyForm, category_id: flatCategories[0]?.id || '' })
  }

  function openEdit(product) {
    setEditor({ mode: 'edit', product })
    setForm({
      name: product.name,
      category_id: product.category_id,
      price: String(product.price),
      compare_at_price: product.compare_at_price ? String(product.compare_at_price) : '',
      description: product.description || '',
      is_active: product.is_active,
      is_featured: Boolean(product.is_featured),
      is_new: Boolean(product.is_new),
      images: product.images || [],
      variants: []
    })
  }

  async function onPickFile(event) {
    const file = event.target.files && event.target.files[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const dataUrl = await compress(file)
      const uploaded = await adminApi.upload(dataUrl, file.name)
      setForm((f) => ({ ...f, images: [...f.images, uploaded.url].slice(0, 8) }))
    } catch (e) {
      setError(e.message)
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  function setField(key, value) { setForm((f) => ({ ...f, [key]: value })) }

  function setVariant(index, key, value) {
    setForm((f) => ({ ...f, variants: f.variants.map((v, i) => (i === index ? { ...v, [key]: value } : v)) }))
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = {
        name: form.name,
        category_id: form.category_id,
        price: form.price,
        compare_at_price: form.compare_at_price || null,
        description: form.description,
        is_active: form.is_active,
        is_featured: form.is_featured,
        is_new: form.is_new,
        images: form.images
      }
      if (editor.mode === 'create') {
        payload.variants = form.variants
        const created = await adminApi.createProduct(payload)
        setNotice(`Added ${created.product.name}.`)
      } else {
        await adminApi.updateProduct(editor.product.id, payload)
        setNotice(`Saved ${form.name}.`)
      }
      setEditor(null)
      load()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function remove(product) {
    if (!window.confirm(`Delete ${product.name}? Products with orders are hidden instead.`)) return
    try {
      const res = await adminApi.deleteProduct(product.id)
      setNotice(res.archived ? res.message : `Deleted ${product.name}.`)
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Catalogue</p>
          <h1 className="mt-2 font-display text-4xl">Products</h1>
          <p className="mt-1 text-sm text-smoke">{meta.total} products in the catalogue</p>
        </div>
        <button type="button" onClick={openCreate} className="btn-dark">New product</button>
      </header>

      {notice && <p className="rounded-xl border border-ink/10 bg-white px-4 py-3 text-sm">{notice}</p>}
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Search products" className="input max-w-xs" />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} className="input max-w-[180px]">
          <option value="all">All products</option>
          <option value="active">Visible in store</option>
          <option value="hidden">Hidden</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
        {loading ? (
          <div className="grid place-items-center py-20"><Spinner className="h-7 w-7" /></div>
        ) : rows.length === 0 ? (
          <p className="px-6 py-16 text-center text-sm text-smoke">No products match that search.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-left text-[10px] uppercase tracking-[0.18em] text-smoke">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-b border-ink/5 last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.image ? <img src={p.image} alt="" className="h-12 w-10 rounded-lg object-cover" /> : <div className="h-12 w-10 rounded-lg bg-mist" />}
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-smoke">{p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-smoke">{p.category_name}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{money(p.price)}</td>
                  <td className={`px-4 py-3 text-right tabular-nums ${p.stock_total < 1 ? 'text-red-600' : ''}`}>{p.stock_total}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] ${p.is_active ? 'bg-mist text-ink' : 'bg-ink/10 text-smoke'}`}>
                      {p.is_active ? 'Live' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => openEdit(p)} className="text-[11px] uppercase tracking-[0.14em] underline-offset-4 hover:underline">Edit</button>
                    <button type="button" onClick={() => remove(p)} className="ml-4 text-[11px] uppercase tracking-[0.14em] text-smoke underline-offset-4 hover:text-red-600 hover:underline">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {meta.page_count > 1 && (
        <div className="flex items-center justify-between text-sm">
          <button type="button" className="btn-light" disabled={meta.page <= 1} onClick={() => setPage((p) => Math.max(p - 1, 1))}>Previous</button>
          <span className="text-smoke">Page {meta.page} of {meta.page_count}</span>
          <button type="button" className="btn-light" disabled={meta.page >= meta.page_count} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}

      {editor && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 sm:p-8">
          <form onSubmit={save} className="w-full max-w-3xl rounded-3xl bg-white p-6 sm:p-8">
            <div className="flex items-start justify-between">
              <div>
                <p className="eyebrow">{editor.mode === 'create' ? 'New product' : 'Edit product'}</p>
                <h2 className="mt-1 font-display text-2xl">{editor.mode === 'create' ? 'Add to the catalogue' : form.name}</h2>
              </div>
              <button type="button" onClick={() => setEditor(null)} className="rounded-full border border-ink/15 px-3 py-1 text-xs uppercase tracking-[0.14em] text-smoke">Close</button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="label">Name</span>
                <input className="input" value={form.name} onChange={(e) => setField('name', e.target.value)} required />
              </label>
              <label className="block">
                <span className="label">Category</span>
                <select className="input" value={form.category_id} onChange={(e) => setField('category_id', e.target.value)} required>
                  <option value="">Choose a category</option>
                  {flatCategories.map((c) => (
                    <option key={c.id} value={c.id}>{c.parent_id ? `— ${c.name}` : c.name}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label">Price</span>
                <input className="input" type="number" min="0" step="0.01" value={form.price} onChange={(e) => setField('price', e.target.value)} required />
              </label>
              <label className="block">
                <span className="label">Compare at price</span>
                <input className="input" type="number" min="0" step="0.01" value={form.compare_at_price} onChange={(e) => setField('compare_at_price', e.target.value)} placeholder="Optional" />
              </label>
              <div className="flex items-end gap-4 text-sm">
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.is_active} onChange={(e) => setField('is_active', e.target.checked)} /> Visible</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.is_new} onChange={(e) => setField('is_new', e.target.checked)} /> New in</label>
              </div>
              <label className="block sm:col-span-2">
                <span className="label">Description</span>
                <textarea className="input min-h-24" value={form.description} onChange={(e) => setField('description', e.target.value)} />
              </label>
            </div>

            <div className="mt-6">
              <span className="label">Images</span>
              <div className="flex flex-wrap items-center gap-3">
                {form.images.map((url, index) => (
                  <div key={`${url}-${index}`} className="relative">
                    <img src={url} alt="" className="h-24 w-20 rounded-xl object-cover" />
                    <button
                      type="button"
                      onClick={() => setField('images', form.images.filter((_, i) => i !== index))}
                      className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-ink text-xs text-white"
                      aria-label="Remove image"
                    >×</button>
                  </div>
                ))}
                <button type="button" onClick={() => fileRef.current && fileRef.current.click()} className="grid h-24 w-20 place-items-center rounded-xl border border-dashed border-ink/25 text-xs text-smoke" disabled={uploading}>
                  {uploading ? <Spinner className="h-5 w-5" /> : 'Upload'}
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickFile} />
              </div>
              <p className="mt-2 text-xs text-smoke">JPG, PNG or WEBP. Images are resized to 1200px and stored on the store's own storage.</p>
            </div>

            {editor.mode === 'create' && (
              <div className="mt-6">
                <span className="label">Variants</span>
                <div className="space-y-2">
                  {form.variants.map((v, index) => (
                    <div key={index} className="flex gap-2">
                      <input className="input" placeholder="Size" value={v.size} onChange={(e) => setVariant(index, 'size', e.target.value)} />
                      <input className="input" placeholder="Colour" value={v.color} onChange={(e) => setVariant(index, 'color', e.target.value)} />
                      <input className="input max-w-[110px]" type="number" min="0" placeholder="Stock" value={v.stock} onChange={(e) => setVariant(index, 'stock', e.target.value)} />
                      <button type="button" className="px-3 text-sm text-smoke hover:text-red-600" onClick={() => setForm((f) => ({ ...f, variants: f.variants.filter((_, i) => i !== index) }))}>×</button>
                    </div>
                  ))}
                </div>
                <button type="button" className="mt-2 text-[11px] uppercase tracking-[0.16em] text-smoke underline-offset-4 hover:underline" onClick={() => setForm((f) => ({ ...f, variants: [...f.variants, { size: '', color: '', stock: 0 }] }))}>
                  Add variant
                </button>
              </div>
            )}

            <div className="mt-8 flex items-center justify-end gap-3">
              <button type="button" onClick={() => setEditor(null)} className="btn-light">Cancel</button>
              <button type="submit" className="btn-dark" disabled={saving}>{saving ? 'Saving…' : editor.mode === 'create' ? 'Create product' : 'Save changes'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
