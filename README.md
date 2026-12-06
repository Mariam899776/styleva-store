# STYLEVA

A fashion store: React storefront, Express API and Postgres (Supabase).

## Stack

- **Client** — React 18, Vite, Tailwind CSS, React Router
- **Server** — Express, one serverless function on Vercel, Supabase JS client
- **Database** — Supabase Postgres with row level security, a `place_order` RPC that recomputes prices and checks stock

## Features

**Storefront**

- Home, shop with filters, product pages with variants, wishlist, cart
- Checkout with cash on delivery or card-on-delivery options, order confirmation
- Customer accounts: sign up, sign in, password reset, addresses, order history
- Product reviews and a newsletter form

**Studio (admin dashboard, `/admin`)**

- Overview: revenue, orders, products, customers, 14-day revenue chart, recent orders, low stock
- Orders: search, filter, open an order, change status, cancel (cancels restock the variants)
- Products: create, edit, delete, image upload, variants
- Categories: add, rename, reorder, delete when empty
- Inventory: stock by variant, low stock alerts, inline quantity edits
- Customers: list, search, order history, grant or revoke admin
- Reviews: approve, hide, delete
- Settings: store name, logo, shipping fee, free shipping threshold, discount, payment options, announcement bar

Every `/api/admin/*` route checks the signed-in user's session against `profiles.is_admin` on the server. Hiding a button in the UI is not the access control.

## Local setup

```bash
npm --prefix client install
npm install
```

Copy `.env.example` to `.env` and fill in your own Supabase project values (URL, anon key, service role key). The client reads `client/.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

```bash
npm --prefix client run build   # build the client
npm run dev                     # API on :4000
```

## Deploying

The repository deploys to Vercel as one project: the client builds to static files, and `api/gateway.js` rewrites `/api/*` into the Express app. Set the same four environment variables in the Vercel project.

The database schema is in `db/` and the catalogue seed data is generated from `scripts/catalog.mjs`. Apply the SQL in `db/` to a fresh Supabase project before the first run.

## Admin access

Admin rights are the `profiles.is_admin` flag on a normal account. There is no separate admin login, and no default admin account is shipped with this repository.
