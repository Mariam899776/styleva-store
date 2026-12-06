import { Link } from 'react-router-dom'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function Spinner({ className = 'h-5 w-5' }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function Stars({ rating = 0, size = 'text-sm', showCount, count = 0 }) {
  const rounded = Math.round(Number(rating))
  return (
    <span className={`inline-flex items-center gap-1 ${size}`} aria-label={`${Number(rating).toFixed(1)} out of 5`}>
      <span className="tracking-[0.12em] text-blushdeep">
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={n <= rounded ? '' : 'text-ink/15'}>★</span>
        ))}
      </span>
      {showCount && <span className="text-xs text-smoke">({count})</span>}
    </span>
  )
}

export function QtyStepper({ value, onChange, max = 10, min = 1, size = 'md' }) {
  const pad = size === 'sm' ? 'h-8 w-8 text-sm' : 'h-11 w-11'
  return (
    <div className="inline-flex items-center rounded-full border border-ink/15">
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} className={`${pad} grid place-items-center rounded-full text-ink transition hover:bg-mist disabled:opacity-30`} disabled={value <= min} aria-label="Decrease quantity">−</button>
      <span className="min-w-8 text-center text-sm tabular-nums">{value}</span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} className={`${pad} grid place-items-center rounded-full text-ink transition hover:bg-mist disabled:opacity-30`} disabled={value >= max} aria-label="Increase quantity">+</button>
    </div>
  )
}

export function EmptyState({ title, body, action, to = '/shop' }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink/15 bg-white/60 px-6 py-16 text-center">
      <p className="font-display text-2xl">{title}</p>
      {body && <p className="mt-2 max-w-sm text-sm text-smoke">{body}</p>}
      {action && <Link to={to} className="btn-dark mt-6">{action}</Link>}
    </div>
  )
}

export function Breadcrumbs({ items = [] }) {
  return (
    <nav className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-smoke" aria-label="Breadcrumb">
      <Link to="/" className="transition hover:text-ink">Home</Link>
      {items.map((item, i) => (
        <span key={`${item.label}-${i}`} className="flex items-center gap-2">
          <span className="text-ink/25">/</span>
          {item.to ? <Link to={item.to} className="transition hover:text-ink">{item.label}</Link> : <span className="text-ink">{item.label}</span>}
        </span>
      ))}
    </nav>
  )
}

export function SectionHeading({ eyebrow, title, action, actionTo, center }) {
  return (
    <div className={`mb-8 flex flex-wrap items-end justify-between gap-4 ${center ? 'flex-col items-center text-center' : ''}`}>
      <div>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="text-balance text-3xl leading-[1.05] sm:text-4xl">{title}</h2>
      </div>
      {action && actionTo && (
        <Link to={actionTo} className="link-line text-[11px] font-medium uppercase tracking-[0.18em]">{action}</Link>
      )}
    </div>
  )
}

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="grid min-h-[50vh] place-items-center"><Spinner className="h-7 w-7" /></div>
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  return children
}

export function Field({ label, error, children, hint }) {
  return (
    <label className="block">
      {label && <span className="label">{label}</span>}
      {children}
      {hint && !error && <span className="mt-1 block text-[11px] text-smoke">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  )
}
