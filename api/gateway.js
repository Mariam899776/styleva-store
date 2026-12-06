const app = require('../server/app')

// Requests are rewritten to this function as /api/gateway?__p=<path after /api/>.
// Rebuild the original URL so the Express app sees its normal routes and query.
module.exports = (req, res) => {
  const q = req.query || {}
  const raw = q.__p
  const path = Array.isArray(raw) ? raw.join('/') : raw
  if (typeof path === 'string') {
    const rest = Object.keys(q)
      .filter((k) => k !== '__p')
      .map((k) => {
        const v = q[k]
        const vals = Array.isArray(v) ? v : [v]
        return vals.map((one) => encodeURIComponent(k) + '=' + encodeURIComponent(String(one))).join('&')
      })
      .filter(Boolean)
      .join('&')
    req.url = '/api/' + path + (rest ? '?' + rest : '')
  }
  return app(req, res)
}
