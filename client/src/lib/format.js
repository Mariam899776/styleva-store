export function money(value, currency = 'USD') {
  const n = Number(value || 0)
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(n)
}

export function pct(price, compareAt) {
  if (!compareAt || Number(compareAt) <= Number(price)) return 0
  return Math.round(((Number(compareAt) - Number(price)) / Number(compareAt)) * 100)
}

export function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

export function orderNumber() {
  const stamp = Date.now().toString(36).toUpperCase().slice(-6)
  const rand = Math.random().toString(36).toUpperCase().slice(2, 5)
  return `SV-${stamp}${rand}`
}

export function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || 'S'
}
