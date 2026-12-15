# NovaMobil Admin Implementation Tracker

Last reviewed: 2026-12-15. This checklist describes checked-in code, not live Supabase state. No production database, Render secret values, supplier accounts, or paid-service credentials were inspected.

## Repository and current architecture

- Next.js App Router, React, TypeScript, Tailwind CSS, Supabase JS, custom CSS, Render Node service.
- Storefront catalog is one JSON document in `public.nova_catalog`; `app/data.ts` provides demo defaults and `app/db.ts` normalizes older catalog entries.
- Existing SQL is the additive `schema.sql`; it assumes `public.orders` already exists. Live columns, grants, RLS policies and migration execution must be verified in Supabase.
- Public orders created by the newer checkout use `public.nova_orders`; old orders remain in `public.orders` and are merged in admin lists.
- Admin APIs currently authorize with a shared `ADMIN_TOKEN`; this is not per-user Supabase Auth/RBAC and is a blocker for a team/production admin.
- A versioned migration now defines admin users, role permissions, and audit-log storage, but it has not been applied to live Supabase and is not yet the active login/authorization path. Audit events written before migration are intentionally skipped.
- Render preview protection is handled by `PREVIEW_PASSWORD`; public launch and SEO indexing are separate switches.
- Build is available via `npm run build`. Browser E2E is in `tests/flows.py`; Python/Playwright availability and live Supabase behavior have not been verified here.

## 30 modules

Status key: **Partial** means a real, limited implementation exists; it is not production-complete. **Not started** means no working module is checked in.

1. [x] **Intelligent dashboard — Partial.** Consent-based analytics summaries, product views and daily chart exist. Sales, profit, locality/channel breakdowns, targets, tasks, alerts and date-range comparisons remain.
2. [x] **Order management — Partial.** New and legacy lists, basic statuses and server-side price/stock checks exist. Editing/duplication, PDFs, assignment, payment reconciliation and full workflow states remain.
3. [x] **Customer CRM — Partial.** Leads and phone-grouped legacy clients exist. Individual profiles, segmentation, lifetime value, tasks and conversation history remain.
4. [ ] **Profit calculator — Not started.** No costs, expenses, historical line costs, tax settings or profit reporting.
5. [ ] **Commercial offers — Not started.** No quotation lifecycle or branded PDFs.
6. [x] **Advanced product management — Partial.** Catalog fields, bilingual labels, media upload and editing exist. Rich descriptions, specifications, history and publication workflow remain.
7. [x] **Bulk import — Partial.** XML/CSV preview and merge by numeric ID exist. XLSX/JSON, supplier feeds, background jobs, rollback and 50k-scale processing remain.
8. [x] **Product variants — Partial.** Sizes/colors are semicolon-based product fields; independent variant SKUs, stock and pricing remain.
9. [ ] **Supplier management — Not started.**
10. [x] **Stock synchronization — Partial.** Manual `stockCount` and server-side checkout checks exist; unknown is `-1`. Supplier sync/reservations and discrepancy jobs remain.
11. [x] **Automatic pricing — Partial.** Product discounts and coupons exist. Markup/margin rules and approval workflows remain.
12. [ ] **Product bundles — Not started.**
13. [x] **Lead center — Partial.** Contact form, lead statuses and source product are stored. Kanban, scoring, sources, tasks and conversion reporting remain.
14. [x] **SEO manager — Partial.** Robots/sitemap and Product JSON-LD are gated by launch settings. Metadata editor, redirects, Search Console and SEO diagnostics remain.
15. [ ] **AI content generator — Not started.** No AI provider is configured; do not generate simulated results.
16. [x] **Abandoned cart recovery — Partial.** Consent-gated capture, restore links and Resend/Twilio worker endpoints exist. Provider credentials and external cron are optional/unconfigured until supplied.
17. [x] **Promotions and discounts — Partial.** Product discounts/coupon limits exist. Stacking, scheduled and segment promotions remain.
18. [ ] **Competitor analysis — Not started.** Only permitted/manual/authorized data sources should be added.
19. [x] **Marketing analytics — Partial.** First-party consent analytics exists. GA4/Ads/Meta/TikTok integrations are not configured.
20. [x] **Delivery management — Partial.** A demo distance estimate exists; real zones, slots, route planning and reconciliation remain.
21. [ ] **Installation management — Not started.**
22. [ ] **Warranties, returns and claims — Not started.**
23. [x] **Visual storefront editor — Partial.** Inline homepage editor handles banners, category order/titles/images. Full section CMS, preview, versions and scheduling remain.
24. [x] **Employees and permissions — Partial foundation only.** Versioned tables and a permission lookup function exist in a migration; no invitation/login/role management UI or enforcement is wired yet. Current access still uses one shared token.
25. [x] **Security and audit — Partial.** Server-only service key, shared-token checks, upload validation, preview gate, and non-blocking audit writes exist. Audit writes are unavailable until migration is applied; per-user auth/MFA, broad rate limits, actor attribution, verified live RLS and backup/restore remain.
26. [ ] **AI sales assistant — Not started.**
27. [x] **Product demand analysis — Partial.** Consented views and product visitor counts exist. Search, wishlist, conversion and confidence analysis remain.
28. [x] **Profit protection — Partial.** Server recalculates catalog prices/coupons and known stock. Costs, margins, exception approvals and profitability checks remain.
29. [x] **Website health monitor — Partial.** `/api/health` is present. Broken links/images, schema drift, integrations and scheduled job monitors remain.
30. [ ] **AI Business Director — Not started.**

## Phased plan and progress

### Phase 1 — Foundation
- [x] Inspect checked-in project structure, admin, routes, dependencies, deployment and SQL.
- [x] Record known live-schema limitation: only checked-in SQL is available; verify live Supabase before further migrations.
- [x] Add an additive versioned admin roles/permissions/audit migration; it is not applied and intentionally does not alter legacy `orders` security without a live-consumer review.
- [ ] Reconcile the legacy `orders` table shape, grants, RLS and consumers in staging before changing its policies.
- [ ] Add individual Supabase Auth identities, RBAC, MFA-ready session handling and secure bootstrap; retire shared-token-only access after migration.
- [x] Define RLS/revokes for new admin identity, permission and audit tables; add initial server-side audit events for catalog/order/lead/coupon edits.
- [x] Add Zod server validation for checkout/contact; [ ] extend schemas and add authorization tests for every admin mutation.
- [ ] Add migration/staging validation and documented backup/restore process.

### Phase 2 — Core commerce
- [ ] Normalize catalog/variants while preserving JSON catalog and product/category IDs during migration.
- [ ] Add supplier, stock, price history and variant models.
- [ ] Complete server-paginated products/orders/customers and robust imports.
- [ ] Build profitability, offers, and bundles from actual historical costs.

### Phase 3 — Sales operations
- [ ] CRM, lead pipeline, delivery, installation, returns and warranty workflows.

### Phase 4 — Marketing and SEO
- [ ] Complete consent-aware analytics, promotions, SEO manager, storefront CMS, and authorized competitor inputs.

### Phase 5 — AI
- [ ] Add optional provider configuration, human-reviewed content, sales assistance, demand analysis and business summaries.
- [ ] No paid provider is activated without explicit approval and configured credentials.

### Phase 6 — Quality assurance
- [ ] Add unit/integration/RLS/authorization/import/financial tests and reliable mobile E2E coverage.
- [ ] Run typecheck, lint, production build and staging migrations before any production rollout.

## Production blockers / external dependencies

- Verify and back up the live Supabase schema before migrations; `schema.sql` assumes `public.orders` exists and does not prove its actual shape or current RLS.
- Configure server-only Supabase URL/service secret and admin credentials in Render; never store secrets in Git or chat.
- Replace demo catalog/prices and publish approved terms, privacy, returns, delivery, warranty and data-retention policies before collecting real customer data.
- Checkout is phone-confirmed, not an online payment integration. Do not claim online payments, supplier inventory synchronization or paid AI integrations.
- The current shared `ADMIN_TOKEN` must be replaced with individual accounts/roles before multiple employees use the panel.
- Render Free has resource/sleep limitations. Large imports, scheduled jobs and 50,000+ product operations need staging benchmarks and suitable infrastructure.
- Python/Playwright browser tests and live DB behavior must be run in an environment with those dependencies and staging credentials.
