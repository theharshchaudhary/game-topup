# Project memory

## Product intent & audience

- Frontend for a game top-up (voucher/denomination purchase) website: storefront (landing, catalog, checkout, order tracking) + admin panel.
- Designed to integrate with a Laravel API; a single API service layer abstracts all data access. Runs on seeded/mock data until `VITE_API_BASE_URL` is set in `.env`; expected REST endpoints include `/api/games`, `/api/orders`, `/api/admin/stats`.

## Brand personality & voice

- Gamer-commerce tone: energetic, trust-focused (transaction security signals), but clean and professional rather than noisy.
- Trust elements emphasized: stats, "how it works" guide, payment variety.

## Visual design & UX direction

- Built with Vite + React, JSX, Tailwind CSS, lucide-react icons (no other UI/icon packages).
- Storefront: hero, featured/popular game sections, catalog with search/genre filters/sorting, game detail pages with denomination picker + Player ID/server inputs.
- Cart as drawer with quantity controls; checkout groups payment methods by type (e-wallets, QRIS, virtual accounts, convenience stores, cards), supports promo codes (e.g. `WELCOME10`), fee calculation, order confirmation screen.
- Order tracking by reference number with progress timeline.
- Admin: hash-routed under `#/admin`, sidebar shell, dashboard (revenue stats, 7-day chart, top games, recent orders), game/denomination CRUD with visibility/featured/hot toggles, order management with status changes/search/filters, promo campaigns, payment method config.
- Hash-based routing used throughout.
- Admin auth required (credentials stored securely, not recorded here).

## Decisions, constraints & rationale

- All data access goes through one API service layer so swapping mock data → Laravel API requires no page changes.
- Promo logic and fee calculation handled client-side for now; expected to move behind Laravel API.
- Type check + production build verified passing.

## Open questions & assumptions

- Exact Laravel API routes/response shapes not yet finalized; assumed REST conventions.
- Assumption: payments are recorded/validated server-side; frontend only collects selection + promo.
- Unresolved: real admin auth flow (token/session handling) once Laravel API is live.