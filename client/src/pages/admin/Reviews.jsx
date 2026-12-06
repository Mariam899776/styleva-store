import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../../lib/adminApi'
import { Spinner, Stars } from '../../components/ui'

export default function AdminReviews() {
  const [rows, setRows] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    adminApi.reviews({ filter })
      .then((d) => { setRows(d.reviews); setError('') })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [filter])

  useEffect(() => { load() }, [load])

  async function toggle(review) {
    try { await adminApi.setReviewPublished(review.id, !review.is_published); load() } catch (e) { setError(e.message) }
  }
  async function remove(review) {
    if (!window.confirm('Delete this review for good?')) return
    try { await adminApi.deleteReview(review.id); load() } catch (e) { setError(e.message) }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow">Feedback</p>
        <h1 className="mt-2 font-display text-4xl">Reviews</h1>
        <p className="mt-1 text-sm text-smoke">{rows.length} reviews in this view</p>
      </header>
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="flex gap-2">
        {['all', 'published', 'pending'].map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.16em] ${filter === f ? 'bg-ink text-white' : 'border border-ink/15 text-smoke hover:text-ink'}`}>{f}</button>
        ))}
      </div>
      {loading ? <div className="grid place-items-center py-20"><Spinner className="h-7 w-7" /></div> : (
        <div className="space-y-3">
          {rows.length === 0 && <p className="rounded-2xl border border-ink/10 bg-white px-6 py-14 text-center text-sm text-smoke">Nothing here.</p>}
          {rows.map((r) => (
            <article key={r.id} className="rounded-2xl border border-ink/10 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-3">
                    <Stars rating={r.rating} />
                    <span className="text-sm font-medium">{r.title || 'No title'}</span>
                    {!r.is_published && <span className="rounded-full bg-mist px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-smoke">hidden</span>}
                  </div>
                  <p className="mt-2 text-sm text-smoke">{r.body}</p>
                  <p className="mt-2 text-xs text-smoke">{r.author_name} · {r.product_name} · {new Date(r.created_at).toLocaleDateString('en-GB')}</p>
                </div>
                <div className="flex gap-3 text-[11px] uppercase tracking-[0.14em]">
                  <button type="button" onClick={() => toggle(r)} className="underline-offset-4 hover:underline">{r.is_published ? 'Hide' : 'Approve'}</button>
                  <button type="button" onClick={() => remove(r)} className="text-smoke underline-offset-4 hover:text-red-600 hover:underline">Delete</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
