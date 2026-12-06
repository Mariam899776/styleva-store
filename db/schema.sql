-- STYLEVA store schema
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  parent_id uuid references public.categories(id) on delete cascade,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text not null default '',
  details jsonb not null default '[]'::jsonb,
  category_id uuid not null references public.categories(id) on delete restrict,
  price numeric(10,2) not null check (price >= 0),
  compare_at_price numeric(10,2) check (compare_at_price is null or compare_at_price > price),
  currency text not null default 'USD',
  is_featured boolean not null default false,
  is_new boolean not null default false,
  is_active boolean not null default true,
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  sold_count int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_active_idx on public.products(is_active);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text not null default '',
  position int not null default 0
);
create index if not exists product_images_product_idx on public.product_images(product_id);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  color text not null,
  color_hex text not null default '#111111',
  sku text unique not null,
  stock int not null default 0 check (stock >= 0),
  unique (product_id, size, color)
);
create index if not exists product_variants_product_idx on public.product_variants(product_id);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text default 'Home',
  full_name text not null,
  phone text not null,
  line1 text not null,
  line2 text default '',
  city text not null,
  state text default '',
  postal_code text default '',
  country text not null default 'Egypt',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists addresses_user_idx on public.addresses(user_id);

create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity int not null check (quantity between 1 and 20),
  created_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  phone text not null,
  status text not null default 'pending' check (status in ('pending','confirmed','shipped','delivered','cancelled')),
  payment_method text not null default 'cod' check (payment_method in ('cod')),
  subtotal numeric(10,2) not null check (subtotal >= 0),
  shipping numeric(10,2) not null default 0 check (shipping >= 0),
  discount numeric(10,2) not null default 0 check (discount >= 0),
  total numeric(10,2) not null check (total >= 0),
  shipping_address jsonb not null,
  notes text default '',
  created_at timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders(user_id);
create index if not exists orders_created_idx on public.orders(created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  size text,
  color text,
  unit_price numeric(10,2) not null check (unit_price >= 0),
  quantity int not null check (quantity > 0),
  line_total numeric(10,2) not null check (line_total >= 0),
  image_url text
);
create index if not exists order_items_order_idx on public.order_items(order_id);

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  author_name text not null default 'STYLEVA customer',
  rating int not null check (rating between 1 and 5),
  title text default '',
  body text not null default '',
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index if not exists reviews_product_idx on public.reviews(product_id);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Triggers and functions
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), coalesce(new.email,''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

create or replace function public.refresh_product_rating() returns trigger
language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  pid := coalesce(new.product_id, old.product_id);
  update public.products p
    set rating_avg = coalesce((select round(avg(rating)::numeric, 2) from public.reviews where product_id = pid and is_published), 0),
        rating_count = (select count(*) from public.reviews where product_id = pid and is_published)
  where p.id = pid;
  return null;
end $$;

drop trigger if exists reviews_rating on public.reviews;
create trigger reviews_rating after insert or update or delete on public.reviews
  for each row execute function public.refresh_product_rating();

-- Atomic order placement: validates price, stock and totals on the server.
create or replace function public.place_order(
  p_user uuid,
  p_email text,
  p_phone text,
  p_address jsonb,
  p_notes text,
  p_items jsonb
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_item jsonb;
  v_qty int;
  v_variant record;
  v_subtotal numeric := 0;
  v_shipping numeric := 0;
  v_total numeric := 0;
  v_order_id uuid;
  v_number text;
  v_lines jsonb := '[]'::jsonb;
  v_image text;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'empty_cart';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((v_item->>'quantity')::int, 0);
    if v_qty < 1 or v_qty > 20 then raise exception 'invalid_quantity'; end if;

    select v.id, v.size, v.color, v.stock, v.product_id, p.price, p.name, p.is_active
      into v_variant
      from public.product_variants v
      join public.products p on p.id = v.product_id
      where v.id = (v_item->>'variant_id')::uuid
      for update;

    if not found then raise exception 'variant_not_found'; end if;
    if not v_variant.is_active then raise exception 'product_unavailable'; end if;
    if v_variant.stock < v_qty then raise exception 'insufficient_stock'; end if;

    select url into v_image from public.product_images
      where product_id = v_variant.product_id order by position limit 1;

    v_subtotal := v_subtotal + (v_variant.price * v_qty);
    v_lines := v_lines || jsonb_build_object(
      'product_id', v_variant.product_id,
      'variant_id', v_variant.id,
      'product_name', v_variant.name,
      'size', v_variant.size,
      'color', v_variant.color,
      'unit_price', v_variant.price,
      'quantity', v_qty,
      'line_total', v_variant.price * v_qty,
      'image_url', v_image
    );

    update public.product_variants set stock = stock - v_qty where id = v_variant.id;
    update public.products set sold_count = sold_count + v_qty where id = v_variant.product_id;
  end loop;

  v_shipping := case when v_subtotal >= 120 then 0 else 9 end;
  v_total := v_subtotal + v_shipping;
  v_number := 'SV-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(md5(random()::text), 1, 5));

  insert into public.orders (order_number, user_id, email, phone, status, payment_method, subtotal, shipping, discount, total, shipping_address, notes)
  values (v_number, p_user, p_email, p_phone, 'pending', 'cod', v_subtotal, v_shipping, 0, v_total, p_address, coalesce(p_notes, ''))
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, variant_id, product_name, size, color, unit_price, quantity, line_total, image_url)
  select v_order_id, (l->>'product_id')::uuid, (l->>'variant_id')::uuid, l->>'product_name', l->>'size', l->>'color',
         (l->>'unit_price')::numeric, (l->>'quantity')::int, (l->>'line_total')::numeric, l->>'image_url'
  from jsonb_array_elements(v_lines) l;

  return jsonb_build_object(
    'id', v_order_id,
    'order_number', v_number,
    'status', 'pending',
    'subtotal', v_subtotal,
    'shipping', v_shipping,
    'total', v_total,
    'email', p_email,
    'phone', p_phone,
    'created_at', now(),
    'shipping_address', p_address,
    'items', (select coalesce(jsonb_agg(row_to_json(oi)), '[]'::jsonb) from public.order_items oi where oi.order_id = v_order_id)
  );
end $$;

revoke all on function public.place_order(uuid, text, text, jsonb, text, jsonb) from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.reviews enable row level security;
alter table public.newsletter_subscribers enable row level security;

drop policy if exists "catalog read" on public.categories;
create policy "catalog read" on public.categories for select using (true);

drop policy if exists "products read" on public.products;
create policy "products read" on public.products for select using (is_active or public.is_admin());

drop policy if exists "product images read" on public.product_images;
create policy "product images read" on public.product_images for select using (true);

drop policy if exists "variants read" on public.product_variants;
create policy "variants read" on public.product_variants for select using (true);

drop policy if exists "profiles self read" on public.profiles;
create policy "profiles self read" on public.profiles for select using (auth.uid() = id);

drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "addresses owner" on public.addresses;
create policy "addresses owner" on public.addresses for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "carts owner" on public.carts;
create policy "carts owner" on public.carts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "cart items owner" on public.cart_items;
create policy "cart items owner" on public.cart_items for all
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));

drop policy if exists "orders self read" on public.orders;
create policy "orders self read" on public.orders for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "order items self read" on public.order_items;
create policy "order items self read" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));

drop policy if exists "wishlist owner" on public.wishlists;
create policy "wishlist owner" on public.wishlists for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "reviews read" on public.reviews;
create policy "reviews read" on public.reviews for select using (is_published or auth.uid() = user_id or public.is_admin());

drop policy if exists "reviews insert own" on public.reviews;
create policy "reviews insert own" on public.reviews for insert with check (auth.uid() = user_id);

drop policy if exists "reviews update own" on public.reviews;
create policy "reviews update own" on public.reviews for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "reviews delete own" on public.reviews;
create policy "reviews delete own" on public.reviews for delete using (auth.uid() = user_id);

drop policy if exists "newsletter insert" on public.newsletter_subscribers;
create policy "newsletter insert" on public.newsletter_subscribers for insert with check (true);

-- ---------------------------------------------------------------------------
-- Privileges: no client may grant itself admin or write money fields
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

revoke all on public.products from anon, authenticated;
revoke all on public.product_images from anon, authenticated;
revoke all on public.product_variants from anon, authenticated;
revoke all on public.categories from anon, authenticated;
revoke all on public.profiles from anon, authenticated;
revoke all on public.orders from anon, authenticated;
revoke all on public.order_items from anon, authenticated;
revoke all on public.addresses from anon, authenticated;
revoke all on public.carts from anon, authenticated;
revoke all on public.cart_items from anon, authenticated;
revoke all on public.wishlists from anon, authenticated;
revoke all on public.reviews from anon, authenticated;
revoke all on public.newsletter_subscribers from anon, authenticated;

grant select on public.categories, public.products, public.product_images, public.product_variants to anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant select, insert, update, delete on public.addresses to authenticated;
grant select, insert, update, delete on public.carts to authenticated;
grant select, insert, update, delete on public.cart_items to authenticated;
grant select on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant select, insert, update, delete on public.wishlists to authenticated;
grant select on public.reviews to anon, authenticated;
grant insert, update, delete on public.reviews to authenticated;
grant insert on public.newsletter_subscribers to anon, authenticated;

-- Service role (used by the Node API) needs full access; RLS is bypassed for it.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
