# Luminary Reading Library — Smart Reading Library Management System

A full-stack Reading Library Management System built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui-style Radix primitives**, **Lucide React**, **date-fns**, and **Supabase (PostgreSQL & Auth)**.

## Features

### Public Landing Page (`/`)
- Bright, modern library showcase with custom hero photography, navigation (`Home`, `About Us`, `Facilities`, `Membership Plans`, `Contact Us`), and opening/closing hours.
- **Live Seat Availability** widget displaying **Total Seats**, **Available Seats** (vacant only), and **Occupied Seats** (auto-refreshes every 15s).
- Monthly membership plans, Google Maps embed, **WhatsApp Enquiry** button, **Call Now** button, and social links.

### Admin-Only Dashboard (`/admin`)
- Protected by Supabase Auth + `admin_profiles` role check (or Local Preview Mode session when Supabase env vars are not set).
- **4 Separate Dashboard Statistics**: Total Seats, Vacant Seats, Occupied Seats (with occupancy % calculated strictly from occupied seats), and Reserved Seats (tracked separately).
- **Movie-Ticket-Style Interactive Seat Layout**:
  - 🟢 **Green = Vacant** (Available) — click to assign as Occupied or Reserved, select existing unassigned member or create new member, set dates, fee, and payment status, or remove seat.
  - 🔴 **Red = Occupied** — click to view Member Name, Seat Number, Contact Number, Membership Expiry Date, Payment Status, **Change Seat** (transfer to another vacant seat), or **Release Seat**.
  - 🟡 **Yellow = Reserved** — click to view Reserved Member Name, Seat Number, Reservation Date, Expected Start Date, Reservation Status, **Convert to Occupied**, or **Cancel Reservation**.
- Search seats by seat number or member name, filter by `Vacant` / `Occupied` / `Reserved`, and add/remove seats.
- **Members (`/admin/members`)**, **Payments (`/admin/payments`)**, and **Seat History (`/admin/history`)** management pages.

## Setup & Deployment

### 1. Local Preview Mode (Out of the Box)
Run without any external credentials:
```bash
npm install
npm run dev
```
Open `http://localhost:3000`. Data persists locally in `.local-data/library-db.json`.
Default demo admin login: `admin@luminarylibrary.in` / `Admin@1234`.

### 2. Production with Supabase & Vercel
1. Create a Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL Editor.
2. Create an admin user in Supabase Authentication, then insert their UUID into `public.admin_profiles`:
   ```sql
   insert into public.admin_profiles (id, email, full_name, role)
   values ('<AUTH_USER_UUID>', 'admin@yourdomain.com', 'Library Owner', 'admin');
   ```
3. Copy `.env.example` to `.env.local` (or configure in Vercel Environment Variables):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy directly to Vercel.
