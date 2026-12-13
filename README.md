# CreatorBridge Ethiopia — MVP

A runnable MVP of **CreatorBridge Ethiopia**: a creator marketplace plus influencer-marketing
**attribution** workspace for Ethiopian brands.

Brands discover creators, book them, track deliverables and payments, hand out tracking links / coupons / QR codes,
import shop orders from CSV, and see **attributed** sales, ROAS and CPL-style metrics in ETB.

The app uses Next.js, Prisma and PostgreSQL. You need a PostgreSQL database for local development and deployment.
No Telebirr, CBE or other payment-provider accounts are required.

---

## Quick start

```bash
cd creatorbridge-mvp
npm install
cp .env.example .env      # Windows: Copy-Item .env.example .env
# Set DATABASE_URL to your PostgreSQL connection string and AUTH_SECRET to a long random string.
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

Then open <http://localhost:3000>.

`npm run setup` does the push + seed in one step. `npm run db:reset` wipes and re-seeds.

## Deploying to Vercel

1. Create a hosted PostgreSQL database (for example, with Neon or Supabase).
2. In Vercel, open **Project Settings → Environment Variables** and add:
   - `DATABASE_URL`: the PostgreSQL connection string provided by your database host.
   - `AUTH_SECRET`: a long, random secret (at least 32 characters).
   - `NEXT_PUBLIC_APP_URL`: your deployed app URL, such as `https://your-project.vercel.app`.
3. Before the first deployment, apply the Prisma schema to the hosted database with `npx prisma db push`,
   using that database's `DATABASE_URL`. This project does not run schema changes automatically during Vercel builds.
4. Deploy or redeploy the project.

Do not use a local SQLite `file:` URL for Vercel: its filesystem is ephemeral and will not persist application data.

### Demo accounts

All demo accounts use the password **`demo1234`**.

| Role | Email | Notes |
| --- | --- | --- |
| Brand | `brand@ethiofresh.et` | EthioFresh — juice & snack brand, richest demo data |
| Brand | `brand@sheba.et` | Sheba Beauty — second brand for admin comparisons |
| Creator | `beza@creatorbridge.et` | Verified lifestyle creator with bookings |
| Admin | `admin@creatorbridge.et` | Verification queue, accounts, audit log |

Other seeded creators can be reached through discovery; their logins follow `firstname@creatorbridge.et` where seeded
(see `prisma/seed.ts`).

---

## What is in this MVP

### Marketplace
- Public landing page, register and login.
- Creator profiles: niche, location, platforms, followers, engagement, rate cards, portfolio, availability.
- Discovery with search, niche / platform / location filters, sorting, verified-only toggle.
- Shortlists with side-by-side comparison and booking from the comparison table.
- Brand profile page and creator self-service profile editing.

### Campaigns & bookings
- Campaign list with budget, committed spend, attributed revenue and ROAS.
- Campaign creation and status changes (active / paused / completed).
- Booking request → accept / decline / **counter offer** → brand accepts or declines counter.
- Deliverables with due dates: submit link → brand approves or requests revision.
- Per-booking message thread.
- Payment milestones: brand records, marks paid with a reference, creator confirms or disputes.

### Attribution
- One tracking link, coupon and QR code generated automatically when a booking is accepted.
- `/r/[code]` records a click (timestamp, referrer, user agent) and redirects to a campaign landing page.
- Order CSV import with column mapping, row validation and duplicate protection.
- Versioned attribution engine (rule **v1.0**) with immutable `Attribution` rows.
- Replay of unattributed orders when new clicks or coupons appear.
- Attributed-order CSV export.

### Analytics & trust
- Brand dashboard and analytics: attributed revenue trend, ROAS by campaign, campaign comparison, creator contribution.
- Creator dashboard: earnings, delivery workload, own tracking performance.
- Admin: verification queue (approve / reject with a note), accounts list, append-only audit log.
- In-app notifications.

---

## Attribution rule v1.0

Documented in `src/lib/attribution/engine.ts` (`ATTRIBUTION_RULE_VERSION`):

1. **Coupon match wins.** If an order carries a coupon code belonging to a collaboration, attribute to it.
2. **Otherwise last click.** Use the most recent tracked click **within 30 days before** the order.
3. **No future clicks.** A click after the order never counts.
4. **Cancelled orders are skipped.** Refunds (full or partial) reduce net attributed revenue.
5. **Immutable results.** Each attribution stores method, rule version, matched click and booking. Re-running the
   engine only fills gaps; it never overwrites an existing match.

The UI states clearly that these are **attributed sales, not proven incremental sales**.

---

## Order CSV format

Required: `external_id`, `order_date`, `total`.
Optional: `customer_name`, `status`, `coupon_code`, `refund_amount`.

Accepted aliases and date formats (`YYYY-MM-DD`, `DD/MM/YYYY`) are handled in `src/lib/attribution/csv.ts`. A sample CSV
is downloadable from **Attribution → Import orders**.

Duplicate protection is `(organizationId, externalId)` — re-importing the same file is safe.

---

## Project map

```
src/
  app/
    page.tsx                 Public landing
    login/ register/         Auth pages
    r/[code]/route.ts        Click tracking redirect
    track/[code]/page.tsx    Public campaign landing
    api/qr/[code]/route.ts   QR SVG generator
    api/analytics/export/    Attributed-orders CSV
    (app)/                   Authenticated workspace
      dashboard/ creators/ shortlists/ campaigns/ bookings/
      deliverables/ payments/ attribution/ analytics/
      notifications/ profile/ admin/
  actions/                   Server actions (auth, creators, campaigns, bookings, attribution, notifications)
  lib/
    attribution/             Engine + CSV mapping
    analytics.ts             Aggregations for dashboards
    auth.ts session.ts       Session cookie, role guards
    money.ts status.ts       ETB formatting, status labels
    db.ts                    Prisma client
prisma/
  schema.prisma              Data model
  seed.ts                    Demo data
scripts/smoke.mjs            HTTP smoke test against a running dev server
```

---

## Security model (MVP)

- Session is a signed JWT in an httpOnly cookie (`cb_session`, 7 days), signed with `AUTH_SECRET`.
- Brand users are scoped to their organization in every query and server action.
- Creators can only see their own bookings, deliverables, payments and attribution.
- Admin-only pages call `requireRole("ADMIN")`.
- Passwords are hashed with bcrypt.

For production you would add rate limiting, email verification, password reset, CSRF hardening and a real secret
manager. This MVP is deliberately single-tenant-per-browser and local.

---

## Notes and limitations

- Payments are **manual tracking** in this phase (no Telebirr / CBE / escrow integration).
- Search, dashboards and analytics read PostgreSQL directly; no background jobs or webhooks.
- Order import is CSV only (no Shopify/WooCommerce connectors yet).
- This is a vertical slice of the 68-week project plan, not the full 19-module platform.

## Checks

```bash
npm run typecheck       # TypeScript, strict
npm run smoke           # with the dev server running in another terminal
```

`npm run smoke` signs in as the seeded brand, creator and admin, requests every page and verifies the tracking
redirect increments clicks.
