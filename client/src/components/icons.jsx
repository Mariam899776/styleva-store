const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: 'false'
}

export function SearchIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <circle cx="11" cy="11" r="6.25" />
      <path d="M15.6 15.6 20 20" />
    </svg>
  )
}

export function HeartIcon({ className = 'h-5 w-5', filled = false }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} fill={filled ? 'currentColor' : 'none'}>
      <path d="M12 20s-7.2-4.35-7.2-9.4A4.3 4.3 0 0 1 12 7.7a4.3 4.3 0 0 1 7.2 2.9C19.2 15.65 12 20 12 20Z" />
    </svg>
  )
}

export function UserIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <circle cx="12" cy="8.6" r="3.6" />
      <path d="M5.4 19.6a6.9 6.9 0 0 1 13.2 0" />
    </svg>
  )
}

export function BagIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M5.6 8h12.8l.9 11.2a1.2 1.2 0 0 1-1.2 1.3H5.9a1.2 1.2 0 0 1-1.2-1.3L5.6 8Z" />
      <path d="M9.2 10.4V7.2a2.8 2.8 0 0 1 5.6 0v3.2" />
    </svg>
  )
}

export function CloseIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" />
    </svg>
  )
}
