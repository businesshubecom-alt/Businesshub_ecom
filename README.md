# Bzness Hub — Multi-Vendor Marketplace

Frontend application for **Bzness Hub**, a multi-vendor e-commerce marketplace combined with a membership, 3-level referral commission, segregated 6-bucket wallet, and daily prize contest ecosystem.

## Tech Stack

- **Framework**: Next.js (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4 (Brand tokens: Tomato Red `#E84B3C`, Navy Blue `#172D4F`, White `#FFFFFF`)
- **State & Networking**: Redux Toolkit, React Redux, Axios (`withCredentials: true` for HTTP-only cookies)
- **Forms & Validation**: React Hook Form + Zod
- **Charts & Icons**: Recharts, Lucide React
- **Media & Payments**: Signed Cloudinary uploads, Razorpay / Cashfree frontend checkout integration

## Environment Setup

Copy `.env.example` to `.env`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_API_MODE=mock
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
NEXT_PUBLIC_RAZORPAY_KEY_ID=
NEXT_PUBLIC_CASHFREE_ENV=sandbox
```

Set `NEXT_PUBLIC_API_MODE=live` when connecting to your independent Node.js + Express.js + MongoDB REST API.

## Scripts

- `npm install` — Install dependencies
- `npm run dev` — Start development server
- `npm run build` — Create production build
- `npm run start` — Run production server
- `npm run test` — Run Vitest unit & routing tests
- `npm run lint` — Run ESLint

## Architecture

- `src/app/(customer)/` — Storefront, catalogue, multi-vendor product offers, unified cart & checkout, customer account, membership, referrals & 6-bucket wallet
- `src/app/vendor/` — Approval-gated Vendor Central (analytics, products/SKUs, orders/shipping, settlements, store & KYC)
- `src/app/admin/` — Super Admin control panel (users, vendors/KYC, products/offers, orders, memberships, referrals, 10%/5%/5% commissions, wallets, withdrawals, daily prize contests, reports)
- `src/services/` — 14 modular Axios API services + `src/services/mocks/` fallback adapters
- `src/store/` — Redux Toolkit store & slices (`auth`, `cart`, `wallet`, `ui`)
