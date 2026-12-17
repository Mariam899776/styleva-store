# STYLEVA

A fashion store: React storefront, Express API and Postgres (Supabase).

Live: https://styleva-orcin.vercel.app
![The live site](docs/screenshot.jpg)

## The problem

A small clothing brand sells through Instagram messages, so stock, sizes and order status live in a phone. This site puts the catalogue, the cart, the order and the admin work in one place: customers browse and order, and the shop manages products, stock, orders and reviews from a dashboard.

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

## How orders stay correct

`place_order` is a Postgres function, not client code. It reads the cart, recomputes every price from the product table, checks stock for each variant, and only then writes the order and the order items. The browser never sends a price, so a tampered cart cannot change what is charged. Row level security means a customer can read their own orders and nothing else.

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

## Tests

There are no automated tests in this repository yet. The flows were checked by hand against the seeded catalogue: signup, add to cart, checkout with each payment option, an order with a size that just went out of stock, admin status change, and cancel (which returns the stock). The deployed instance runs the same seed and its `/api/health` reports the product count.

## Deploying

The repository deploys to Vercel as one project: the client builds to static files, and `api/gateway.js` rewrites `/api/*` into the Express app. Set the same four environment variables in the Vercel project.

The database schema is in `db/` and the catalogue seed data is generated from `scripts/catalog.mjs`. Apply the SQL in `db/` to a fresh Supabase project before the first run.

## Admin access

Admin rights are the `profiles.is_admin` flag on a normal account. There is no separate admin login, and no default admin account is shipped with this repository.

## What it does not do

- No payment gateway. Checkout records the order and the chosen method (cash on delivery or card on delivery); nothing is charged online.
- No shipping rate calculation. The shipping fee and the free shipping threshold are fixed in the store settings.
- No email sending of its own. Password reset uses Supabase's mailer, which only reaches project team members until a custom mail domain is set up.
- No automated tests yet.

## License

MIT

## Architecture

![Architecture](docs/architecture.png)

## How this was built

I chose the idea, wrote the requirements and decided what shipped.
An AI assistant wrote a large part of the code with me, including most of the first drafts.
I reviewed every file, ran the app and the tests, and fixed what broke.
When something did not match what I wanted, I changed it or had it redone.
The limits above are things I ran into while testing, not guesses.

## Image credits

Product photography comes from [Pexels](https://www.pexels.com/license/) (free to use, no
attribution required). The files are downloaded and re-encoded at 800x800 into
`client/public/images/products/` and served from this repository, so the store never depends
on a third-party image host staying up. Each product's source photo id is the number in its
original Pexels URL.
