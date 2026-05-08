-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. STORE CONFIG
create table store_configs (
  id integer primary key default 1,
  name text not null,
  tagline text,
  operational_hours text,
  popup_title text,
  popup_message text,
  popup_store_hours text,
  popup_extra_info text,
  popup_image_url text,
  is_popup_active boolean default true,
  contact_whatsapp text,
  contact_telegram text,
  contact_instagram text,
  theme_color text default '#F472B6',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint single_row check (id = 1)
);

-- 2. CATEGORIES
create table categories (
  id text primary key,
  name text not null,
  emoji text,
  order_index integer default 0,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. PRODUCTS
create table products (
  id serial primary key,
  slug text unique not null,
  name text not null,
  normal_price integer not null,
  current_price integer not null,
  category_id text references categories(id) on delete set null,
  badge text,
  status text check (status in ('ready', 'limited', 'habis')) default 'ready',
  description text,
  features jsonb default '[]'::jsonb, -- array of strings
  faq jsonb default '[]'::jsonb, -- array of objects {question, answer}
  gradient_from text,
  gradient_to text,
  image_url text,
  emoji text,
  is_active boolean default true,
  views integer default 0,
  clicks integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. BANNERS
create table banners (
  id serial primary key,
  title text,
  subtitle text,
  image_url text not null,
  order_index integer default 0,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. FLASH SALES
create table flash_sales (
  id serial primary key,
  product_id integer references products(id) on delete cascade not null,
  sale_price integer not null,
  start_at timestamp with time zone not null,
  end_at timestamp with time zone not null,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS Policies
-- Enable Row Level Security
alter table store_configs enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table banners enable row level security;
alter table flash_sales enable row level security;

-- Public can read active data
create policy "Public can view store configs" on store_configs for select using (true);
create policy "Public can view active categories" on categories for select using (is_active = true);
create policy "Public can view active products" on products for select using (is_active = true);
create policy "Public can view active banners" on banners for select using (is_active = true);
create policy "Public can view active flash sales" on flash_sales for select using (is_active = true);

-- Storage bucket creation (run in Supabase UI or using storage-api)
-- Bucket 1: images  → Store config / popup hero image
insert into storage.buckets (id, name, public) values ('images', 'images', true) on conflict do nothing;
create policy "Public Access images" on storage.objects for select using ( bucket_id = 'images' );
create policy "Auth Insert images" on storage.objects for insert with check ( bucket_id = 'images' and auth.role() = 'authenticated' );
create policy "Auth Update images" on storage.objects for update using ( bucket_id = 'images' and auth.role() = 'authenticated' );
create policy "Auth Delete images" on storage.objects for delete using ( bucket_id = 'images' and auth.role() = 'authenticated' );

-- Bucket 2: product-images → Product photos
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true) on conflict do nothing;
create policy "Public Access product-images" on storage.objects for select using ( bucket_id = 'product-images' );
create policy "Auth Insert product-images" on storage.objects for insert with check ( bucket_id = 'product-images' and auth.role() = 'authenticated' );
create policy "Auth Update product-images" on storage.objects for update using ( bucket_id = 'product-images' and auth.role() = 'authenticated' );
create policy "Auth Delete product-images" on storage.objects for delete using ( bucket_id = 'product-images' and auth.role() = 'authenticated' );

-- Bucket 3: banner-images → Promo banner photos
insert into storage.buckets (id, name, public) values ('banner-images', 'banner-images', true) on conflict do nothing;
create policy "Public Access banner-images" on storage.objects for select using ( bucket_id = 'banner-images' );
create policy "Auth Insert banner-images" on storage.objects for insert with check ( bucket_id = 'banner-images' and auth.role() = 'authenticated' );
create policy "Auth Update banner-images" on storage.objects for update using ( bucket_id = 'banner-images' and auth.role() = 'authenticated' );
create policy "Auth Delete banner-images" on storage.objects for delete using ( bucket_id = 'banner-images' and auth.role() = 'authenticated' );

-- Function to automatically update updated_at
create or replace function handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger store_configs_updated_at before update on store_configs for each row execute procedure handle_updated_at();
create trigger categories_updated_at before update on categories for each row execute procedure handle_updated_at();
create trigger products_updated_at before update on products for each row execute procedure handle_updated_at();
create trigger banners_updated_at before update on banners for each row execute procedure handle_updated_at();
create trigger flash_sales_updated_at before update on flash_sales for each row execute procedure handle_updated_at();

-- RPC: Atomically increment view_count for a product
create or replace function increment_view_count(row_id integer)
returns void as $$
begin
  update products set views = views + 1 where id = row_id;
end;
$$ language plpgsql security definer;

-- RPC: Atomically increment clicks (order_click_count) for a product
create or replace function increment_order_click_count(row_id integer)
returns void as $$
begin
  update products set clicks = clicks + 1 where id = row_id;
end;
$$ language plpgsql security definer;

-- ============================================================
-- ADMIN WRITE POLICIES (authenticated role)
-- These allow the admin dashboard to INSERT / UPDATE / DELETE.
-- Without these, mutations only work if RLS is fully disabled
-- which would expose write access to anonymous users.
-- ============================================================

-- store_configs
create policy "Admin manage store_configs"
  on store_configs for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- categories
create policy "Admin manage categories"
  on categories for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- products
create policy "Admin manage products"
  on products for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- banners
create policy "Admin manage banners"
  on banners for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- flash_sales
create policy "Admin manage flash_sales"
  on flash_sales for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
