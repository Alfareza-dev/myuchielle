# Prompt: Myuchielle — Digital Product Price List Web App
> Versi 2.0 — Updated dengan revisi UI/UX

## 🎯 PROJECT OVERVIEW

Build a **cute, pink-themed digital product price list website** called **Myuchielle**. This is a **catalog-only web app** — users browse product prices and are redirected to contact channels for ordering. There is no shopping cart or payment integration.

**Tech Stack:**
- Framework: **Next.js 14+ (App Router)**
- Database & Auth: **Supabase** (PostgreSQL + Supabase Auth)
- Styling: **Tailwind CSS**
- Deployment-ready: Vercel-compatible

---

## 🎨 DESIGN THEME

- **Color palette:** Pink-dominant — primary `#F472B6` (pink-400), accent `#EC4899` (pink-500), light background `#FDF2F8` (pink-50), white cards
- **Typography:** Rounded, soft fonts — use `font-family: 'Nunito', sans-serif` (import from Google Fonts)
- **Style:** Cute, feminine, pastel aesthetic — rounded corners (`rounded-2xl`, `rounded-3xl`), soft shadows, playful hover animations
- **Icons:** Lucide React or HeroIcons (outline style)
- **Animations:** Subtle bounce, fade-in on scroll, smooth transitions (Framer Motion optional)
- **Overall feel:** Think kawaii e-commerce — clean, bright, and delightful ✨

---

## 🗄️ DATABASE SCHEMA (Supabase)

```sql
-- Store configuration (single row, always 1 record)
CREATE TABLE store_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_name TEXT DEFAULT 'Myuchielle',
  store_tagline TEXT DEFAULT 'Your Digital Needs, Delivered Cute 💕',
  -- Popup fields
  is_popup_active BOOLEAN DEFAULT true,
  popup_title TEXT DEFAULT 'Selamat Datang! 💕',
  popup_message TEXT DEFAULT 'Terima kasih sudah mampir ke Myuchielle!',
  popup_store_hours TEXT DEFAULT 'Senin–Sabtu, 09.00–21.00 WIB',
  popup_extra_info TEXT, -- info tambahan bebas (pengiriman, promo dll)
  -- Contact channels
  wa_number TEXT, -- format: 628xxxxxxxxxx
  wa_message_template TEXT DEFAULT 'Halo kak, saya mau order {product_name} 🛍️',
  telegram_username TEXT, -- tanpa @
  instagram_username TEXT, -- tanpa @
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Product categories
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  icon TEXT, -- emoji string
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Products
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  image_url TEXT, -- Supabase Storage public URL
  price NUMERIC(12,2) NOT NULL,
  original_price NUMERIC(12,2), -- jika diisi, tampil sebagai harga coret
  status TEXT DEFAULT 'published' CHECK (status IN ('published', 'draft', 'out_of_stock')),
  is_featured BOOLEAN DEFAULT false,
  is_best_seller BOOLEAN DEFAULT false, -- MANUAL toggle oleh admin
  is_new BOOLEAN DEFAULT false,
  sort_order INT DEFAULT 0,
  faq JSONB DEFAULT '[]', -- array of {question: string, answer: string}
  -- Analytics columns
  view_count INT DEFAULT 0,        -- +1 setiap halaman detail produk dibuka
  order_click_count INT DEFAULT 0, -- +1 setiap tombol "Order Sekarang" diklik
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Flash sale
CREATE TABLE flash_sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  sale_price NUMERIC(12,2) NOT NULL,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Banners / Iklan Foto (homepage carousel, max 3 slides)
CREATE TABLE banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url TEXT NOT NULL, -- Supabase Storage public URL — WAJIB foto
  title TEXT,              -- opsional overlay teks
  subtitle TEXT,           -- opsional overlay teks
  link_url TEXT,           -- opsional tap/click destination
  sort_order INT DEFAULT 0, -- urutan slide (1, 2, 3)
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Catatan penting schema:**
- `products.view_count` → di-increment via Supabase RPC function saat halaman detail dibuka (server-side, bukan client langsung)
- `products.order_click_count` → di-increment via API route saat user klik tombol "Order Sekarang" (sebelum redirect ke WA/IG/Tele)
- `products.is_best_seller` → **tidak otomatis**, admin yang memutuskan berdasarkan data view & order click yang tampil di dashboard
- `banners` → dirancang untuk maksimal 3 slide foto aktif sekaligus

**Supabase RLS Policies:**
```sql
-- Public read access
CREATE POLICY "Public can read published products" ON products FOR SELECT USING (status = 'published');
CREATE POLICY "Public can read active categories" ON categories FOR SELECT USING (is_active = true);
CREATE POLICY "Public can read active banners" ON banners FOR SELECT USING (is_active = true);
CREATE POLICY "Public can read store config" ON store_config FOR SELECT USING (true);
CREATE POLICY "Public can read active flash sales" ON flash_sales FOR SELECT USING (is_active = true);

-- Admin full access (via service role key di server-side)
-- Semua operasi admin menggunakan supabaseAdmin client dengan service role key
```

**Supabase Storage Buckets:**
```
product-images  → public bucket, untuk foto produk
banner-images   → public bucket, untuk foto banner/iklan
```

---

## 📁 PROJECT STRUCTURE

```
/app
  /(public)
    /page.tsx                        ← Homepage
    /product/[slug]/page.tsx         ← Detail produk
    /api/track-view/route.ts         ← POST: increment view_count
    /api/track-order-click/route.ts  ← POST: increment order_click_count
  /(admin)
    /admin/login/page.tsx
    /admin/dashboard/page.tsx
    /admin/products/page.tsx
    /admin/products/new/page.tsx
    /admin/products/[id]/edit/page.tsx
    /admin/categories/page.tsx
    /admin/banners/page.tsx
    /admin/flash-sale/page.tsx
    /admin/store-config/page.tsx
  /middleware.ts                     ← Proteksi route /admin/*
/components
  /public
    PopupModal.tsx
    BannerCarousel.tsx
    CategoryTabs.tsx
    ProductCard.tsx
    ProductGrid.tsx
    SearchBar.tsx
    OrderModal.tsx
    FloatingWAButton.tsx
    FlashSaleBanner.tsx
    CountdownTimer.tsx
    Header.tsx
    Footer.tsx
  /admin
    AdminSidebar.tsx
    ProductForm.tsx
    FAQEditor.tsx
    ImageUploader.tsx       ← Upload ke Supabase Storage
    AnalyticsTable.tsx      ← Tabel view & order click per produk
  /ui
    Badge.tsx
    Button.tsx
    Input.tsx
    Modal.tsx
    LoadingSkeleton.tsx
/lib
  supabase.ts              ← createClient (public)
  supabase-admin.ts        ← createClient (service role, server-side only)
  helpers.ts
/hooks
  useStore.ts
  useFlashSale.ts
```

---

## 🌐 USER-FACING FEATURES

### 1. Popup Info Toko
- Muncul **setiap kali website dibuka** (tidak disimpan di localStorage)
- Semua konten diambil dari `store_config` dan **fully editable** oleh admin
- Fields yang tampil di popup:
  - `popup_title` — judul besar popup
  - `popup_message` — pesan sambutan / pengumuman
  - `popup_store_hours` — jam operasional toko
  - `popup_extra_info` — info tambahan (opsional, misal: "Promo akhir bulan!")
- Tampil sebagai centered modal dengan backdrop blur
- Tombol "Oke, Lihat Produk! 💕" untuk menutup
- Jika `is_popup_active = false`, popup tidak muncul sama sekali

### 2. Homepage

**Header:**
- Nama toko dari `store_config.store_name`
- Tagline dari `store_config.store_tagline`

**Banner Carousel (Foto Iklan):**
- Menampilkan foto dari tabel `banners` (max 3 slide aktif)
- **Konten banner adalah FOTO** yang diupload admin ke Supabase Storage
- Auto-slide setiap 4 detik
- Dot indicator bawah, swipeable di mobile
- Overlay teks opsional (title + subtitle dari database)
- Jika tidak ada banner aktif: tampilkan placeholder gradient pink

**Flash Sale Section** (hanya tampil jika ada flash sale aktif saat ini):
- Background gradient pink-to-rose
- Countdown timer real-time `HH : MM : SS`
- Horizontal scroll produk flash sale
- Badge "FLASH SALE 🔥" di kartu produk

**Search Bar:**
- Full-width, real-time filter
- Filter berdasarkan nama produk
- Tampilkan jumlah hasil: "Menampilkan X produk"

**Category Tabs:**
- Sticky saat scroll
- "Semua" + tiap kategori aktif dengan icon emoji
- Active: background pink-500, text putih

**Product Grid:**
- 2 kolom mobile / 3 kolom desktop
- Skeleton loading pink-100

### 3. Product Card
- Gambar produk (1:1 ratio)
- Badge: `TERLARIS 🏆` / `DISKON %` / `BARU ✨` / `FLASH SALE 🔥` / `HABIS`
- Nama produk (2 baris max)
- Harga (dengan harga coret jika `original_price` diisi)
- Tombol **"Lihat Detail →"**

### 4. Halaman Detail Produk
- Foto produk full-width
- Nama, badge, harga, countdown flash sale (jika aktif)
- Deskripsi produk
- FAQ Accordion
- Tombol **"ORDER SEKARANG 💕"** — sticky bottom mobile
- Saat halaman dibuka: POST ke `/api/track-view` → increment `view_count`

### 5. Order Modal
Tampil sebagai bottom sheet (mobile) / centered modal (desktop):
- **WhatsApp** → `https://wa.me/{wa_number}?text={pesan_otomatis_dengan_nama_produk}`
- **Telegram** → `https://t.me/{telegram_username}`
- **Instagram** → `https://instagram.com/{instagram_username}`
- Sebelum redirect: POST ke `/api/track-order-click` → increment `order_click_count`
- Semua buka di tab baru

### 6. Floating WhatsApp Button
- Fixed bottom-right semua halaman publik
- Pulse ring animation
- Tooltip "Chat Kami 💕" saat hover
- Link langsung ke `wa_number` tanpa preset pesan

---

## 🔐 ADMIN PANEL

### Auth
- Supabase Auth (email + password), 1 akun admin
- Middleware proteksi `/admin/*` → redirect ke `/admin/login`

### Sidebar Navigation
```
📊 Dashboard
📦 Produk
🗂️ Kategori
🖼️ Banner
⚡ Flash Sale
🏪 Info Toko
```

---

### Dashboard Admin

**Stats cards (row):**
- Total Produk Published
- Total Draft
- Flash Sale Aktif
- Total Kategori

**Tabel Analytics Produk** — "Performa Produk 📊":

| Produk | Kategori | Total Views | Total Order Klik | Konversi* | Is Terlaris |
|--------|----------|-------------|-----------------|-----------|-------------|
| Netflix 1 Bln | Netflix | 245 | 87 | 35.5% | ✅ |
| Spotify 1 Bln | Spotify | 180 | 54 | 30.0% | — |

*Konversi = (order_click_count / view_count) × 100%

- Tabel diurutkan default: `order_click_count DESC`
- Kolom bisa di-sort (klik header)
- **Badge "Terlaris"** di tabel menunjukkan `is_best_seller = true`
- Admin dapat toggle `is_best_seller` langsung dari tabel ini (toggle switch inline)
- Tidak ada grafik / chart — cukup tabel angka yang clean

---

### Manajemen Banner (Foto Iklan)

**Deskripsi:** Kelola 3 slide foto iklan di homepage carousel.

**Tampilan:** Grid kartu banner (max 3 kartu aktif ditampilkan dengan urutan jelas)

**Fitur per banner:**
- Upload foto → Supabase Storage bucket `banner-images`
- Preview foto langsung setelah upload
- Field opsional: Judul overlay, Subjudul overlay, URL tujuan saat diklik
- Sort order: 1 / 2 / 3 (urutan tampil di carousel)
- Toggle aktif / nonaktif
- Hapus (foto ikut dihapus dari Storage)

**Validasi:** Maksimal 3 banner aktif sekaligus. Jika sudah 3 aktif, nonaktifkan dulu salah satu untuk mengaktifkan yang lain.

**Image requirements:** Rekomendasi rasio 16:6 atau 2:1, min 800px width. Tampilkan hint ini di UI upload.

---

### Manajemen Produk

**Tabel produk:** Thumbnail | Nama | Kategori | Harga | Views | Order Klik | Status | Aksi

**Form Tambah/Edit Produk:**
- Nama produk *
- Slug (auto-generate, bisa diedit manual)
- Kategori (dropdown)
- Upload gambar → Supabase Storage `product-images` bucket
- Harga jual *
- Harga asli (opsional — untuk tampilkan harga coret)
- Deskripsi (textarea)
- Status: Published / Draft / Stok Habis
- Badges toggle: `[ ] Terlaris` `[ ] Baru` `[ ] Featured`
- Urutan tampil (number)
- FAQ Editor: dynamic list of `{pertanyaan, jawaban}` pairs

**Draft:** status `draft` = tidak tampil di halaman publik

---

### Manajemen Kategori
- Tambah / edit / hapus
- Field: Nama, Icon (emoji), Urutan, Toggle aktif

### Manajemen Flash Sale
- Pilih produk, set harga sale, set start_at & end_at, toggle aktif
- Status otomatis: Akan Datang / Sedang Berjalan / Berakhir

---

### Info Toko (store_config editor)

**Section "Pengaturan Popup":**
- Toggle: Aktifkan popup setiap kunjungan (`is_popup_active`)
- Judul popup (`popup_title`)
- Pesan sambutan (`popup_message`)
- Jam buka toko (`popup_store_hours`)
- Info tambahan (`popup_extra_info`) — opsional
- **Live preview popup** di sisi kanan form (versi kecil/skala, menunjukkan tampilan popup dengan data terkini)

**Section "Kontak Toko":**
- Nomor WhatsApp (`wa_number`) — input dengan prefix `+62`, simpan sebagai `628xxx`
- Template pesan WA (`wa_message_template`) — tampilkan chip highlight untuk variabel `{product_name}`
- Username Telegram (`telegram_username`) — input dengan prefix `@`
- Username Instagram (`instagram_username`) — input dengan prefix `@`

**Section "Identitas Toko":**
- Nama toko (`store_name`)
- Tagline (`store_tagline`)

**Tombol simpan:** "Simpan Perubahan" — full width, pink-500

---

## 🔧 TECHNICAL REQUIREMENTS

### API Routes (Analytics Tracking)

```typescript
// /app/api/track-view/route.ts
// POST { productId: string }
// Increment view_count menggunakan Supabase RPC untuk atomic update
// Rate limiting sederhana: satu IP satu view per produk per sesi (optional)

// /app/api/track-order-click/route.ts  
// POST { productId: string, platform: 'whatsapp' | 'telegram' | 'instagram' }
// Increment order_click_count
// Log platform yang dipilih (untuk info admin, tidak perlu tabel terpisah dulu)
```

### Environment Variables
```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

### Performance
- `next/image` untuk semua gambar
- Skeleton loading pink-100
- ISR `revalidate: 60` untuk halaman detail produk
- Server Components untuk data fetching, Client Components untuk interaksi

### Responsive
- Mobile-first, breakpoints: default → md (768px) → lg (1024px)
- Grid produk: 2 kolom mobile / 3 kolom desktop

### SEO
- Dynamic metadata per produk (title, description, og:image)

---

## 🚀 DEVELOPMENT PHASES (Slicing Per Step)

> ⚠️ Slicing dilakukan **satu per satu** — selesaikan dan verifikasi setiap step sebelum lanjut.

### ✅ Step 1 — Homepage + Popup (MULAI DARI SINI)
- Setup Next.js + Tailwind + Supabase client
- Seed dummy data: store_config, 3 banners, 4 kategori, 12 produk, 1 flash sale
- Komponen: `PopupModal`, `Header`, `BannerCarousel`, `FlashSaleBanner`, `CountdownTimer`, `SearchBar`, `CategoryTabs`, `ProductCard`, `ProductGrid`, `FloatingWAButton`, `Footer`
- Halaman: `/` (homepage) dengan semua section
- **Belum perlu koneksi real Supabase** — gunakan dummy data statis dulu untuk visual

### Step 2 — Halaman Detail + Order Modal
- Halaman `/product/[slug]`
- Komponen: `OrderModal`, FAQ Accordion
- API routes: `track-view`, `track-order-click`

### Step 3 — Admin Login + Dashboard
- `/admin/login` dengan Supabase Auth
- `/admin/dashboard` dengan stats cards + tabel analytics produk
- Middleware proteksi route

### Step 4 — Admin CRUD Produk & Kategori
- `/admin/products` — tabel + filter
- `/admin/products/new` dan `[id]/edit` — form lengkap dengan image upload
- `/admin/categories`

### Step 5 — Admin Banner, Flash Sale, Info Toko
- `/admin/banners` — upload foto iklan, max 3 aktif
- `/admin/flash-sale`
- `/admin/store-config` — semua field popup + kontak + identitas + live preview

### Step 6 — Koneksi Supabase Real + RLS
- Ganti semua dummy data dengan Supabase queries
- Setup RLS policies
- Setup Storage buckets

### Step 7 — Polish & Deploy
- Animasi & transisi halus
- Error & loading states
- Responsive QA
- Deploy ke Vercel

---

## 🎀 NOTES FOR ANTIGRAVITY

1. **Warna konsisten:** pink-400 (`#F472B6`) sebagai primary di seluruh app
2. **Rounded:** selalu `rounded-2xl` atau `rounded-3xl` untuk card dan modal
3. **Shadow:** `0 4px 24px rgba(244, 114, 182, 0.2)` — jangan pakai shadow abu-abu default
4. **Hover:** semua card dan button wajib `hover:scale-105` + `transition-all duration-200`
5. **Empty states:** gambarkan dengan emoji + teks ramah, jangan biarkan kosong
6. **Error states:** bahasa ramah, bukan technical error message
7. **Loading:** skeleton berwarna pink-100, bukan abu-abu
8. **Font:** import Nunito di `layout.tsx` → `https://fonts.google.com/specimen/Nunito`
9. **is_best_seller:** ini MANUAL toggle admin — jangan auto-calculate dari view_count
10. **Banner = foto:** bukan teks-only, pastikan image upload adalah primary input di form banner