import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 font-display text-5xl">This page has moved on</h1>
      <p className="mt-3 max-w-md text-sm text-smoke">The link you followed does not exist any more. The new season edit is a good place to start.</p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="btn-dark">Back home</Link>
        <Link to="/shop" className="btn-light">Shop all</Link>
      </div>
    </div>
  )
}
