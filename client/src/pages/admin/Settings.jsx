import { useEffect, useRef, useState } from 'react'
import { adminApi } from '../../lib/adminApi'
import { Spinner } from '../../components/ui'

function compress(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read that file.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('That file is not an image.'))
      img.onload = () => {
        const scale = Math.min(1, 600 / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/png'))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

export default function AdminSettings() {
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  useEffect(() => {
    adminApi.settings().then((d) => setForm(d.settings)).catch((e) => setError(e.message))
  }, [])
  useEffect(() => { if (!notice) return undefined; const t = setTimeout(() => setNotice(''), 3500); return () => clearTimeout(t) }, [notice])

  if (error && !form) return <p className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</p>
  if (!form) return <div className="grid place-items-center py-24"><Spinner className="h-8 w-8" /></div>

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  async function onPickLogo(event) {
    const file = event.target.files && event.target.files[0]
    if (!file) return
    setUploading(true)
    try {
      const dataUrl = await compress(file)
      const uploaded = await adminApi.upload(dataUrl, file.name)
      set('logo_url', uploaded.url)
    } catch (e) { setError(e.message) } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const saved = await adminApi.saveSettings({
        store_name: form.store_name,
        logo_url: form.logo_url || null,
        shipping_fee: form.shipping_fee,
        free_shipping_threshold: form.free_shipping_threshold,
        discount_percent: form.discount_percent,
        cod_enabled: form.cod_enabled,
        card_enabled: form.card_enabled,
        announcement: form.announcement,
        support_email: form.support_email
      })
      setForm(saved.settings)
      setNotice('Settings saved.')
    } catch (e) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Store</p>
        <h1 className="mt-2 font-display text-4xl">Settings</h1>
        <p className="mt-1 text-sm text-smoke">Shipping, discounts and payment options used at checkout.</p>
      </header>
      {notice && <p className="rounded-xl border border-ink/10 bg-white px-4 py-3 text-sm">{notice}</p>}
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <form onSubmit={save} className="max-w-3xl space-y-6">
        <section className="rounded-2xl border border-ink/10 bg-white p-6">
          <h2 className="font-display text-2xl">Store identity</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">Store name</span>
              <input className="input" value={form.store_name} onChange={(e) => set('store_name', e.target.value)} required />
            </label>
            <label className="block">
              <span className="label">Support email</span>
              <input className="input" type="email" value={form.support_email || ''} onChange={(e) => set('support_email', e.target.value)} placeholder="hello@styleva.com" />
            </label>
            <label className="block sm:col-span-2">
              <span className="label">Announcement bar text</span>
              <input className="input" value={form.announcement} onChange={(e) => set('announcement', e.target.value)} maxLength={120} />
            </label>
          </div>
          <div className="mt-4">
            <span className="label">Logo</span>
            <div className="flex items-center gap-4">
              {form.logo_url ? <img src={form.logo_url} alt="" className="h-14 w-14 rounded-xl object-contain ring-1 ring-ink/10" /> : <div className="grid h-14 w-14 place-items-center rounded-xl bg-mist text-[10px] uppercase tracking-[0.14em] text-smoke">None</div>}
              <button type="button" onClick={() => fileRef.current && fileRef.current.click()} className="btn-light" disabled={uploading}>{uploading ? 'Uploading…' : 'Upload logo'}</button>
              {form.logo_url && <button type="button" onClick={() => set('logo_url', null)} className="text-[11px] uppercase tracking-[0.14em] text-smoke underline-offset-4 hover:underline">Remove</button>}
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickLogo} />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-ink/10 bg-white p-6">
          <h2 className="font-display text-2xl">Shipping and discounts</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="label">Shipping fee</span>
              <input className="input" type="number" min="0" step="0.01" value={form.shipping_fee} onChange={(e) => set('shipping_fee', e.target.value)} />
            </label>
            <label className="block">
              <span className="label">Free shipping from</span>
              <input className="input" type="number" min="0" step="0.01" value={form.free_shipping_threshold} onChange={(e) => set('free_shipping_threshold', e.target.value)} />
            </label>
            <label className="block">
              <span className="label">Store-wide discount %</span>
              <input className="input" type="number" min="0" max="90" step="0.5" value={form.discount_percent} onChange={(e) => set('discount_percent', e.target.value)} />
            </label>
          </div>
          <p className="mt-3 text-xs text-smoke">The shipping fee and the free shipping threshold are applied to every new order at checkout.</p>
        </section>

        <section className="rounded-2xl border border-ink/10 bg-white p-6">
          <h2 className="font-display text-2xl">Payment options</h2>
          <div className="mt-4 space-y-3 text-sm">
            <label className="flex items-center gap-3">
              <input type="checkbox" checked={form.cod_enabled} onChange={(e) => set('cod_enabled', e.target.checked)} />
              Cash on delivery
            </label>
            <label className="flex items-center gap-3">
              <input type="checkbox" checked={form.card_enabled} onChange={(e) => set('card_enabled', e.target.checked)} />
              Card payments <span className="text-xs text-smoke">(needs a payment provider connected before it can take money)</span>
            </label>
          </div>
        </section>

        <div className="flex justify-end">
          <button type="submit" className="btn-dark" disabled={saving}>{saving ? 'Saving…' : 'Save settings'}</button>
        </div>
      </form>
    </div>
  )
}
