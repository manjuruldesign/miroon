# MIROON

A full-stack ecommerce platform for a Bangladeshi lifestyle brand: a Bangla-first storefront, guest and account checkout, and a complete back office for orders, inventory, customers and finance.

> **Portfolio project.** MIROON is a demo brand. The code comes from a real store I designed and built end to end; the brand, contact details, products and data here are placeholders.

## What's inside

### Storefront
- Home page with hero, curated picks, category tiles, membership and gift sections
- Category, search and product pages with variants, reviews and related products
- Cart, wishlist and checkout (cash on delivery, with SSLCommerz online payment ready to switch on)
- Guest checkout, customer accounts with orders, saved addresses, loyalty points and settings
- Custom gift builder: pick a frame or mug design, personalise the text, preview it live
- Content pages: our story, FAQs, journal, partner programme, legal pages

### Admin dashboard (`/admin`)
- **Orders:** list, filters, status flow, edit, refunds, printable invoices, CSV export
- **Products and inventory:** catalog with variants and images, stock batches with landed cost
- **Customers:** profiles, segments, duplicates merge, archive, export
- **Finance:** double-entry ledger, cash flow, P&L, COD reconciliation, suppliers, costing and break-even, tax/VAT reports, forecasts and alerts
- **Content:** homepage sections, banners, pages, media library, social sharing
- **Settings:** business profile, delivery zones, payment methods, integrations

## Stack

- **Next.js 16** (App Router, React 19, TypeScript)
- **Tailwind CSS v4** with a token-based design system
- **Supabase:** Postgres with row-level security, Auth, Storage
- **Vercel** for hosting

## Run it locally

```bash
npm install
cp .env.example .env.local   # add your own Supabase URL and publishable key
npm run dev
```

You need your own Supabase project. `supabase/migrations/` holds the later migrations (finance, payments, guest checkout, custom gifts); the base catalog and order tables (`categories`, `products`, `product_variants`, `customers`, `orders`, `order_items`, `profiles`) must exist first. Staff access is controlled by `profiles.role` (`admin` or `staff`).

## Design and build

Designed in Figma and built by **Md Manjurul Islam**, Senior Product Designer.
