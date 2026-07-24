# 🎀 Myuchielle (C-Pricelist)

> **Your Digital Needs, Delivered Cute 💕**

Myuchielle is a comprehensive, pink-themed digital product catalog and e-commerce web application. Designed with a cute and feminine aesthetic, it serves as a digital storefront where users can browse products, view details, participate in flash sales, and securely checkout. It also features a fully-fledged admin dashboard for store management.

---

## ✨ Key Features

### 🛍️ Public Storefront
- **Cute & Feminine UI**: A pastel pink-dominant aesthetic powered by Tailwind CSS and Framer Motion for smooth, delightful micro-interactions.
- **Dynamic Catalog**: Browse products with advanced filtering, category views, and real-time search.
- **Flash Sales & Promos**: Built-in flash sale countdowns and promotional banners.
- **Checkout & Ordering**: Streamlined checkout process with redirection to external contact channels (WhatsApp, Telegram) and order quantity management.
- **Popup Announcements**: Configurable popups for store hours, special announcements, and promotions.
- **SEO & Performance**: Server-side rendered (SSR) for fast loading times and optimized SEO metadata.

### 🛡️ Admin Dashboard
- **Store Configuration**: Manage store settings, themes, and global configurations dynamically.
- **Catalog Management**: Full CRUD operations for products, categories, and banners.
- **Image Optimization**: Client-side image compression before upload (`browser-image-compression`).
- **Data Import/Export**: CSV support for bulk managing products (`papaparse`).
- **Secure Authentication**: Custom JWT-based authentication system integrated with Supabase Auth, protected by Next.js middleware.
- **Email Notifications**: Integrated email service using `nodemailer` with customizable email templates.

---

## 🚀 Tech Stack

### Core Technologies
- **Framework**: [Next.js 16.2.4 (React 19)](https://nextjs.org/) - App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4, Framer Motion (Animations), Lucide React & React Icons (Iconography)

### Backend & Database
- **Database**: [Supabase](https://supabase.com/) (PostgreSQL)
- **Authentication**: Supabase SSR, Custom JWT (`jose`, `jsonwebtoken`), bcryptjs
- **ORM / Client**: `@supabase/supabase-js`, `@supabase/ssr`

### Utilities
- **Emails**: `nodemailer`
- **Toast Notifications**: `sonner`
- **Data Processing**: `papaparse` (CSV)
- **Media**: `browser-image-compression`, `qrcode.react`

---

## 📁 Project Architecture

The project is structured using the Next.js App Router paradigm, strictly separating public interfaces from admin operations.

```text
C-Pricelist/
├── app/
│   ├── (public)/          # Public-facing storefront pages (Home, Products, Checkout)
│   ├── (admin)/           # Protected admin dashboard routes
│   ├── admin/             # Admin entry points (Login, Setup)
│   ├── api/               # Next.js API Routes (Auth, Emails, Webhooks)
│   ├── auth/              # Authentication-specific routes
│   └── globals.css        # Global Tailwind stylesheets
├── components/
│   ├── admin/             # Admin-specific UI components (Forms, Tables, Charts)
│   ├── public/            # Storefront components (Product Cards, Banners, Nav)
│   └── ui/                # Reusable base components (Buttons, Inputs, Modals)
├── lib/
│   ├── auth.ts            # Authentication helpers
│   ├── jwt.ts             # JWT token generation & verification
│   ├── mailer.ts          # Nodemailer configuration and email dispatch
│   ├── session.ts         # Session management utilities
│   ├── store.ts           # Global store configurations
│   ├── themes.ts          # Theme and UI styling configurations
│   └── supabase/          # Supabase client instances (Client, Server, Admin)
└── supabase/              # Database SQL schemas and migration scripts
```

---

## 🗄️ Database Schema

The PostgreSQL database (via Supabase) manages several core tables:
- **Users**: Admin accounts with hashed passwords and secure authentication data.
- **Products & Categories**: Store inventory, pricing, stock status, and category relationships.
- **Banners & Announcements**: Promotional assets displayed on the storefront.
- **Store Config**: Key-value pairs for global site settings (contact numbers, store hours, maintenance mode).
- **Orders**: Tracking user checkouts and purchase intent.
- **Email Templates**: Dynamic HTML templates for automated email notifications.

*SQL schemas and migrations can be found in the `/supabase` directory.*

---

## 🛠️ Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm, yarn, pnpm, or bun
- A [Supabase](https://supabase.com) account and project

### Installation

1. **Clone the repository:**
   ```bash
   git clone <your-repo-url>
   cd C-Pricelist
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Environment Setup:**
   Create a `.env.local` file in the root directory and add the following variables. Obtain your Supabase keys from your project dashboard.
   ```env
   # Supabase Configuration
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

   # Authentication Secrets
   JWT_SECRET=your_secure_jwt_secret
   
   # Nodemailer SMTP Configuration (Optional, for emails)
   SMTP_HOST=smtp.your-email-provider.com
   SMTP_PORT=465
   SMTP_USER=your_email@example.com
   SMTP_PASS=your_email_app_password
   ```

4. **Database Initialization:**
   Run the SQL scripts located in the `/supabase` directory (starting with `schema.sql`, followed by the migration scripts) in your Supabase SQL Editor to set up the necessary tables and Row Level Security (RLS) policies.

5. **Start Development Server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) to view the storefront.

---

## 🔒 Security & Authentication

- **Admin Access**: The admin panel is strictly protected. Access requires logging in via `/admin/login`.
- **JWT & Proxy**: Next.js Middleware acts as a proxy, verifying JWT sessions on every request to `/app/(admin)` routes to ensure zero unauthorized access.
- **Row Level Security (RLS)**: Supabase RLS policies are implemented to prevent public writes and unauthorized reads at the database level.
- **Password Hashing**: Admin passwords are encrypted using `bcryptjs` before storage.

---

## 🎨 Design System

The application relies on a strictly defined design system tailored for a cute and appealing user experience:
- **Primary Color**: Pink-400 (`#F472B6`)
- **Accent Color**: Pink-500 (`#EC4899`)
- **Background**: Pink-50 (`#FDF2F8`)
- **Typography**: Nunito (Google Fonts) configured via Next.js Font optimization.
- **Styling Details**: Prominent use of rounded corners (`rounded-2xl`, `rounded-3xl`), soft drop-shadows, and micro-interactions (`hover:scale-105` and Framer Motion spring animations).
