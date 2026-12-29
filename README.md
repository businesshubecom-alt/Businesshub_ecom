# Bzness Hub — Multi-Vendor Marketplace

Monolithic Next.js application (frontend + Route Handler API + MongoDB/Mongoose) for **Bzness Hub**, a multi-vendor e-commerce marketplace combined with a membership, 3-level referral commission, segregated 6-bucket wallet, and daily prize contest ecosystem — running on a single port (`3000`).

## Tech Stack

- **Framework**: Next.js (App Router + API Route Handlers), React 19, TypeScript
- **Database & Auth**: MongoDB Atlas with Mongoose, `bcryptjs` password hashing, HTTP-only JWT access & refresh cookies
- **Styling**: Tailwind CSS v4 (Brand tokens: Tomato Red `#E84B3C`, Navy Blue `#172D4F`, White `#FFFFFF`)
- **State & Networking**: Redux Toolkit, React Redux, Axios (`withCredentials: true` on `/api/v1`)
- **Forms & Validation**: React Hook Form + Zod
- **Charts & Icons**: Recharts, Lucide React
- **Media & Payments**: Signed Cloudinary uploads, Razorpay / Cashfree frontend checkout integration

## Environment Setup

Configure `.env` in the project root:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/<database>
NEXT_PUBLIC_API_URL=/api/v1
NEXT_PUBLIC_API_MODE=live
AUTH_SECRET=change-this-in-production
JWT_ACCESS_SECRET=change-this-access-secret-in-production
JWT_REFRESH_SECRET=change-this-refresh-secret-in-production
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
NEXT_PUBLIC_RAZORPAY_KEY_ID=
NEXT_PUBLIC_CASHFREE_ENV=sandbox
```

## Scripts

- `npm install` — Install dependencies
- `npm run dev` — Start the Next.js monolithic app (frontend + `/api/v1/*` backend) on `http://localhost:3000`
- `npm run build` — Create production build
- `npm run start` — Run production server on port `3000`
- `npm run test` — Run Vitest unit & routing tests
- `npm run lint` — Run ESLint

## Architecture

- `src/app/(customer)/` — Storefront, catalogue, multi-vendor product offers, unified cart & checkout, customer account, membership, referrals & 6-bucket wallet
- `src/app/vendor/` — Approval-gated Vendor Central (analytics, products/SKUs, orders/shipping, settlements, store & KYC)
- `src/app/admin/` — Super Admin control panel (users, vendors/KYC, products/offers, orders, memberships, referrals, 10%/5%/5% commissions, wallets, withdrawals, daily prize contests, reports)
- `src/app/api/v1/` — Monolithic Next.js API Route Handlers backed by MongoDB & Mongoose (`src/models/index.ts`, `src/lib/mongodb.ts`, `src/lib/server-auth.ts`)
- `src/services/` — 14 modular Axios API services
- `src/store/` — Redux Toolkit store & slices (`auth`, `cart`, `wallet`, `ui`)
