# Phase Delivery Status

Protocol: Phased Delivery and Gated Reviews (Build -> Gate 1 -> Review -> Gate 2).
Specification: `frontend/frontendPrompt.md`.

## Overall Status

- Step 0 (Orientation and Plan): Completed
- Phase 1 (Foundation): Completed (Build & Review passed)
- Phase 2 (UI Kit): Completed (Build & Review passed)
- Phase 3 (Core Infrastructure and API Layer): Completed (Build & Review passed)
- Phase 4 (Auth Pages, Profile, Header, and Account Menu): Completed (Build & Review passed)
- Phase 5 (Catalog and Product Pages): Completed (Build & Review passed)
- Phase 6 (Cart and Review Flow): Completed (Build & Review passed)
- Phase 7 (Admin Console): Completed (Build & Review passed)
- Phase 8 (Hardening, Performance, Audit, and Final Docs): Completed (Phases 1-8 Complete, Build & Review passed)
- Phase 9 (Light/Dark Theme System, Visual Depth & Living Documentation): Completed (Build & Review passed)
- Phase 9B (Coastal Editorial Palette Refresh & Catalog Tightening): Completed (Build & Verification passed)
- Phase 9C (Dark Mode Surface Separation, Palette Balance & Intro Tightening): Completed (Build & Verification passed)
- Phase 10 (Order Preview, Checkout and Order Placement): Completed (Build, Independent Review & Verification passed)
- Phase 11 (Admin Tags & Stripe Checkout Payment): Completed (Gate 1 Build & Gate 2 Review passed)
- Phase 12 (Customer Orders, Admin Orders & Analytics Dashboard): Completed (Gate 1 Build & Gate 2 Review passed)

## Step 0 Notes

- Read `frontend/frontendPrompt.md` in full and inspected all required backend files.
- Documented discrepancies and confirmed backend quirks in `frontend/docs/backend-notes.md`.
- Environment check: Node `v24.21.0`, npm `11.19.0` (`npm.cmd` required on PowerShell), .NET SDK `10.0.300`.

## Phase 1 Summary

- Scaffolded Vite MPA (`appType: 'mpa'`), TypeScript strict, ESLint layer boundaries, Prettier, Vitest, `env.ts`, `/api` proxy, Royal Market design tokens, latin-only variable fonts, base CSS layers, and 9 production HTML pages.
- Review fixes applied and verified (`npm run check`, 8/8 tests, all 9 `dist/**/*.html` CSP/preloads, 20 ESLint boundary cases).

## Phase 2 Summary

- Implemented all design-system primitives in `src/ui/`, documented in `docs/ui-kit.md`, mounted `ToastHost` in `src/app/mountPage.tsx`, and built dev-only `/ui-kit.html` (excluded from `dist/`).
- Review fixes applied and verified (`npm run check`, 7 test files / 21 tests).

## Phase 3 (Core Infrastructure & API Layer) Summary

- Implemented core storage, logging, error reporter, global handlers, money/text formatters, validators, safe-redirect, link prefetch, HTTP client, ProblemDetails mapper, user error messages, JWT decoding, session/refresh/cross-tab sync, guards, `useResource`/`useMutation`, typed `src/api/*` modules, and `ErrorBoundary` + full `mountPage` bootstrap.
- Phase 3 Review fixes applied:
  1. Added configurable `credentials` to `RequestOptions` and set `credentials: 'include'` on `POST /api/auth/refreshToken`, `login`, `signUp`, and `logout`.
  2. Expanded tests to cover `navigator.locks('rm-refresh')`, `credentials: 'include'`, repeated `tags` query params (`tags=linen&tags=brass`), and out-of-order stale response ignoring in `useResource`.
- Verified `npm run check` passes (`15` test files, `43/43` tests, `typecheck`, `lint`, `build`) and `localStorage` is used solely for `rm.hasSession` in `safe-storage.ts`.

## Phase 4 (Auth Pages, Profile, Header, and Account Menu) Summary (Gate 1)

- Implemented `src/features/cart/` public cart summary store/hook (`cartSummary`, `useCartSummary`, `formatCartBadgeCount`), `src/layouts/SiteShell` (header with `unknown` skeleton, anonymous auth links, authenticated account `Menu` with conditional `Admin` item, cart count badge with `99+` cap, mobile disclosure panel `<768px`, and minimal footer) and `src/layouts/AdminShell` (secondary Products/Categories nav + `usePageAccess('admin')` guard).
- Implemented `src/features/auth/` (`LoginView`, `SignupView`, hooks, pure validation, `copy.ts`) and `src/features/profile/` (`ProfileView`, `useProfilePage`, pure validation, `copy.ts`), and wired `index.html`, `product.html`, `cart.html`, `login.html`, `signup.html`, `profile.html`, and `admin/*.html` page entries.

## Phase 5 (Catalog and Product Detail Pages) Summary (Gate 1)

- Implemented `src/features/catalog/` (`copy.ts`, `catalog-query.ts`, `useCatalogPage.ts`, `ProductCard`, `CatalogFilters`, `CatalogView`) with URL-synced filter/sort/pagination state (`popstate` Back support, 350ms debounced search/price, silent invalid param normalization, explicit `orderDesc=true` for `"Newest"`, 5-minute TTL categories/tags cache, mobile `Dialog` filter drawer, 12-card skeleton grid, eager first row images).
- Implemented `src/features/product/` (`copy.ts`, `variant-selection.ts`, `useProductPage.ts`, `ProductGallery`, `ProductView`) with pure variant resolution (cheapest in-stock default, case-insensitive option matching, unavailable vs. sold-out detection with `aria-disabled` focusability, no-options support), 4:5 `sortOrder` gallery (`loading="eager"` + `fetchpriority="high"` on main image), anonymous Add-to-cart redirect, 1.5s `"Added"` state + toast + `refreshCartSummary`, and inline `409` feedback.

## Phase 6 (Cart and Review Flow) Summary (Gate 1)

- Implemented `src/features/cart/` (`copy.ts`, `cart-operations.ts`, `useCartPage.ts`, `CartItemRow.tsx`, `CartSummaryPanel.tsx`, `CartView.tsx`) and wired [cart/main.tsx](../src/pages/cart/main.tsx).
- Guarded `cart.html` with `usePageAccess('authenticated')`; synchronized the shared `cartSummary` signal on load, optimistic quantity/remove updates, rollbacks, clear cart, and post-validation refetches.
- Wired `400ms` debounced optimistic quantity updates, direct single-item removal (no dialog), `ConfirmDialog` for Clear cart (Cancel focused by default), and `POST /api/cart/validate` ("Review cart") reading `items` and rendering combined `PriceChanged`, `OutOfStock`, `InsufficientStock` ("Set quantity to N"), and `Unavailable` (omitting empty `()`) notices preserved across the post-validate `GET /api/cart` refetch.

## Phase 7 (Admin Console) Summary (Gate 1)

- Implemented `admin/categories.html` (`src/features/admin/categories/`): category list with inline rename (`Enter` saves, `Escape` cancels), `"New category"` form, `ConfirmDialog` delete surfacing `409 Category Has Products` in both a `Banner` and a `Toast`, shared `categories` cache invalidation on every mutation, and skeleton/empty/error states.
- Implemented `admin/index.html` (`src/features/admin/products/`): `"Products"` list reusing `GET /api/products` (`orderDesc: true`) with 350ms debounced search, category filter, URL-synced pagination, `"From {price}"`, stock badges, Edit / View in shop / Delete (`ConfirmDialog` -> toast -> refetch), and responsive desktop table collapsing to stacked labelled cards below `768px`.
- Implemented `admin/product.html` (`src/features/admin/products/`, `options/`, `variants/`):
  - Create mode: Basics (name, description with 2,000-char counter, category select, lowercased tag chip input with `GET /api/tags` suggestions, reorderable image URLs with live thumbnails and Primary badge), toggle-free Options (`"This product has a single version"` at zero options), pure cartesian-product variant combination generator preserving entered prices/stock on regeneration and prompting `ConfirmDialog` above 50 variants, bulk price/stock helpers, indexed server error mapping (`Variants[0].Price`), and redirect to `admin/product.html?id=<newId>`.
  - Edit mode: `GET /api/products/{id}` skeleton + `"View in shop"` link, Details `PATCH` sending only changed fields with `"Unsaved changes"` indicator and `beforeunload` guard, inline option/value rename + `ConfirmDialog` delete (`409` conflicts in banner) + `"Add value"` + `"Add option"` dialog requiring `"Value for existing variants"` when variants exist, variants table with explicit price Save, relative stock adjustment (`Add` / `Remove` delta only), client-side duplicate guard in `"Add variant"` dialog, last-variant delete guard explanation, Danger zone `"Delete product"`, and scroll-preserving refetch + toast after every edit mutation.
- Split admin page entry barrels (`categories.ts`, `products.ts`, `product-editor.ts`) and completed Phase 7 Review fixes: constrained chip and option-value pills for `320px` wrapping, stacked image URL editor cards below `420px`, focused first invalid dynamic/dialog inputs on submit, and expanded tests to `33` test files (`107/107` tests) passing `npm run check` and `npm run format:check`.

## Phase 8 (Hardening, Accessibility, Performance & Documentation) Summary (Final Review)

- Hardened accessibility and progressive enhancement:
  - Added `@view-transition { navigation: none; }` inside `@media (prefers-reduced-motion: reduce)` in `src/styles/motion.css`.
  - Added `headingLevel?: 'h1' | 'h2'` to `EmptyState` and `ErrorState` and wired `headingLevel="h1"` on standalone 404/error states (`ErrorBoundary`, `ProductView`, `CartView`, `AdminProductEditView`).
  - Wired `ariaDescribedBy` between the `Add to cart` button and sold-out/unavailable helper copy in `ProductView`.
  - Added `src/core/navigation/prefetch.test.ts` verifying internal link prefetching, deduplication, and `navigator.connection?.saveData` opt-out.
- Verified all 33 endpoints in Section 3 are typed and wired across `src/api/*` and feature hooks with zero non-existent features or endpoints.
- Produced and finalized `frontend/README.md`, `frontend/docs/architecture.md`, `frontend/docs/deployment.md`, `frontend/docs/qa-checklist.md`, `frontend/docs/ui-kit.md`, `frontend/docs/decisions.md`, `frontend/docs/backend-notes.md`, and `frontend/docs/phase-status.md` (with relative markdown links and env bounds matched to `src/config/env.ts`).
- Confirmed Phases 1-8 pass `npm run format`, `npm run check` (`34` test files / `110` tests, `typecheck`, `eslint`, `vite build`), `npm run format:check`, `npm audit` (`0` vulnerabilities), and all production CSP/font-preload HTML checks.

## Phase 9 (Light/Dark Theme System, Visual Depth & Living Documentation) Summary (Final Review)

- Implemented `@preact/signals` theme store in `src/core/theme/theme.ts` (`theme`, `isDarkMode`, `setTheme`, `toggleTheme`, `initThemeSync`) backed by `rm.theme` in `src/core/storage/safe-storage.ts`, `prefers-color-scheme` fallback, cross-tab `storage` sync, restricted-storage resilience, and `<meta name="theme-color">` chrome matching (`#1B2547` light / `#080D1B` dark).
- Added synchronous `try/catch` inline theme boot `<script>` and dual-theme inline FOUC `<style>` across all 9 production HTML pages plus `ui-kit.html`, and updated `vite.config.ts` `buildProductionCsp()` to emit exact SHA-256 hashes for both `script-src` and `style-src` with zero `'unsafe-inline'`.
- Upgraded `src/styles/tokens.css` (`:root[data-theme='light']` and `:root[data-theme='dark']` with explicit `color-scheme` declarations), `src/styles/base.css`, `src/ui/*`, `SiteShell` (anchored deep royal navy header/footer, inverse `Logo`, `tone="chrome"` account loading `Skeleton`, desktop + mobile `ThemeToggle`), `AdminShell` (`--color-surface-band` sub-nav), `AuthCardLayout` (`useAuthTheme` hook + header `ThemeToggle`), `/ui-kit.html`, and feature CSS modules with stepped surfaces and restrained elevation (`--shadow-surface`, `--shadow-card-hover`, `--shadow-floating`).
- Phase 9 Review fixes applied:
  1. Eliminated CSS Module specificity ties on `SiteShell` header buttons (`ThemeToggle` `tone="chrome"` `.chromeButton` + scoped `.header .rightGroup` rules for `.chromeQuietLink`, `.chromeSecondaryLink`, and `button.mobileMenuButton`), `Banner` `.dismiss`, `AdminProductsView` `.deleteBtn`, and `EditVariantsSection` `.deleteBtn` so light/dark navy contrast is independent of CSS chunk order.
  2. Verified programmatic WCAG 2.2 AA contrast across all 32 Light and Dark semantic token pairs, zero hardcoded colors outside `tokens.css`, exact SHA-256 CSP hashes across all 9 `dist/**/*.html` routes, and zero broken relative links in `docs/*` and `README.md`.
  3. Added private-browsing (`localStorage` throwing `SecurityError`) coverage in `src/core/theme/theme.test.ts`.
- Created `frontend/docs/design-system.md` and updated `docs/ui-kit.md`, `docs/decisions.md`, `docs/architecture.md`, `docs/deployment.md`, `docs/qa-checklist.md`, `README.md`, and `docs/phase-status.md`.
- Verified `npm run format`, `npm run check` (`36` test files / `119` tests, `typecheck`, `eslint`, `vite build`), `npm run format:check`, `npm audit` (`0` vulnerabilities), dual SHA-256 CSP verification across all 9 `dist/**/*.html` routes, and per-page gzip JS totals all under `60 kB`.

## Phase 9B (Coastal Editorial Palette Refresh & Catalog Tightening) Summary

- Refreshed `src/styles/tokens.css`, `src/core/theme/theme.ts`, `public/favicon.svg`, `SiteShell.module.css`, `Skeleton.module.css`, and all 10 HTML entries to the `#194350` Deep Petrol / `#9DBEB8` Soft Sage / `#FFC2B4` Soft Peach / `#FF8882` Warm Coral palette (`#f5f8f7` light canvas / `#0e2026` dark canvas; `#194350` / `#09151A` `theme-color`).
- Tightened `CatalogView.module.css` intro padding/gaps for above-the-fold desktop visibility and unified `CatalogFilters.module.css` onto `--color-surface` with a `1px` `--color-border` divider.
- Updated `docs/design-system.md`, `docs/decisions.md`, `docs/phase-status.md`, and `UiKitPage.tsx`; verified `npm run format`, `npm run check`, `npm run format:check`, WCAG 2.2 AA token contrast, and all 9 `dist/**/*.html` CSP SHA-256 hashes.

## Phase 9C (Dark Mode Surface Separation, Palette Balance & Intro Tightening) Summary

- Re-engineered dark mode surface separation in `src/styles/tokens.css`: `#0B1014` obsidian-slate canvas, `#0D1519` recessed `--color-input-bg`, `#101D23` sunken wells, `#16272E` cards, `#193842` bands, `#1F3944` elevated overlays, and `#194350` Deep Petrol header/footer chrome.
- Balanced all 4 anchor colors across `tokens.css`, `Form.module.css`, `QuantityStepper.module.css`, `Chip.module.css`, `SegmentedOptionGroup.module.css`, and `ProductView.module.css` (Soft Sage `--color-selection-bg` on selected chips/options; Warm Coral `--color-primary` reserved for dark-mode CTAs and cart badge).
- Added `.rm-ornament--compact` in `src/styles/utilities.css` to eliminate excess bottom margin inside `CatalogView`'s intro band, synced all 10 HTML files and `theme.ts`, updated `docs/*`, and verified `npm run check`, `npm run format:check`, WCAG contrast, surface luminance separation, and CSP SHA-256 hashes.

## Phase 10 (Order Preview, Checkout and Order Placement) Summary (Gate 2 Review Passed)

- **Gate 1 Implementation:**
  - Standardized all `40` backend DTO types (`31` `.cs` files) and the `Ecomm.Application/Dtos/` folder/namespace segment from `DTO`/`DTOs` to `Dto`/`Dtos` across all `.NET` projects while preserving camelCase JSON wire contracts.
  - Updated `GlobalExceptionHandler` so `InvalidCartException` (`409 Invalid Cart`) attaches `issues` in `ProblemDetails.Extensions`.
  - Extended `ParsedProblemDetails`, `ApiError`, and `client.ts` (`src/core/http/`) with a generic `extensions` map capturing non-standard top-level ProblemDetails properties without introducing circular or feature-specific dependencies.
  - Added `src/api/orders.api.ts`, order DTO wire types in `src/api/types.ts`, `routes.checkout()`, and `LIMITS.orderAddressMax`.
  - Connected `CartSummaryPanel` (`cart.html`) to `checkout.html` with `"Proceed to checkout"` when the cart has items.
  - Built `checkout.html`, `src/pages/checkout/main.tsx`, `vite.config.ts` MPA input, `eslint.config.js` feature boundary rules for `orders`, and `src/features/orders/` (`copy.ts`, `checkout-validation.ts`, `order-issues.ts`, `useCheckoutPage.ts`, `CheckoutAddressStep.tsx`, `CheckoutPreviewStep.tsx`, `OrderValidationIssuesBanner.tsx`, `CheckoutConfirmation.tsx`, `CheckoutView.tsx`, `CheckoutView.module.css`).
  - Updated `frontendPrompt.md`, `README.md`, `docs/backend-notes.md`, `docs/architecture.md`, `docs/decisions.md`, `docs/deployment.md`, `docs/qa-checklist.md`, and `docs/phase-status.md`.
- **Gate 2 Independent Review & Fixes Applied:**
  1. **Mid-flight address edit race & empty-items preview guard (`CheckoutAddressStep.tsx`, `useCheckoutPage.ts`):** Added `readOnly={submitting}` on the address `Input` during `POST /api/orders/preview` and handled unexpected empty-items preview responses as empty-cart transitions.
  2. **Header cart sync on `409 Invalid Cart` (`useCheckoutPage.ts`, `CheckoutView.tsx`, `pages/checkout/main.tsx`):** Renamed callback prop to `onCartUpdated` (matching `ProductView`) and synchronized `refreshCartSummary()` on `409 Invalid Cart` as well because backend `ValidateCartUseCase` removes `Unavailable` items on the server before throwing.
  3. **Keyboard & mobile error visibility (`CheckoutPreviewStep.tsx`, `useCheckoutPage.ts`):** Added a focusable feedback region (`feedbackRef`, `tabIndex={-1}`) around placement banners so keyboard and mobile users are focused/scrolled to `"Your order needs attention"` or form-level errors on failure, and cleaned up focus timers on unmount.
  4. **Mobile cart sticky bar clearance (`CartView.module.css`) & deployment docs (`docs/deployment.md`):** Increased mobile bottom page padding in `CartView.module.css` to `224px` for `320px` viewports and added `checkout.html` to `docs/deployment.md`.
  5. **Expanded test coverage:** Added tests in `problem-details.test.ts`, `client.test.ts`, and `CheckoutView.test.tsx` covering empty `403` extensions, loading skeleton + `ErrorState` retry, preview failure preserving address, `OutOfStock` structured issues, non-structured `409` fallback, and focus movement.
- **Gate 2 Verification Results:**
  - `dotnet build`: Succeeded (`0 Warning(s)`, `0 Error(s)`). Zero remaining `DTO` type identifiers or `DTOs` namespaces in `.NET` source/project files.
  - `npm run format`, `npm run check`, `npm run format:check`: Passed (`typecheck`, `eslint` with zero layer/a11y errors, `39` Vitest files / `132` tests passed, `vite build` emitted all `10` production routes including `dist/checkout.html` with `checkout` JS `18.05 kB` / `5.56 kB` gzip and dual SHA-256 CSP hashes).
- **Remaining Concerns:**
  - Interactive browser QA against a live PostgreSQL-backed `Ecomm.API` instance across `320px`–`1440px`, light/dark themes, and all order failure states (`docs/qa-checklist.md` Section 6) was not executed headlessly in this pass and remains for manual verification.

## Phase 11 & Phase 12 Summary (Admin Tags, Stripe Payment, Customer Orders, Admin Orders, Dashboard — Gate 2 Review Passed)

- **Gate 1 Implementation:**
  - Added `@stripe/stripe-js` and `@stripe/react-stripe-js` (mapped via `tsconfig.json` `preact/compat` paths), optional `VITE_STRIPE_PUBLISHABLE_KEY` config, and route-scoped Stripe CSP directives in `vite.config.ts`.
  - Built Admin Tags CRUD (`admin/tags.html`), Stripe Payment Element checkout (`checkout.html`), Customer Orders history and detail with 2s/30s webhook polling + `"Continue payment"` (`orders.html`, `order.html`), Admin Orders list/detail with status transitions and paid-order cancel warning (`admin/orders.html`, `admin/order.html`), and Admin Dashboard analytics (`admin/dashboard.html`).
- **Gate 2 Independent Review & Fixes Applied:**
  1. **Tightened Stripe CSP scoping (`vite.config.ts`):** Fixed `allowStripe` path matching so Stripe origins (`js.stripe.com`, `api.stripe.com`, `hooks.stripe.com`) are permitted strictly on `checkout.html` and customer `order.html`, excluding `admin/order.html`.
  2. **Component modularity & responsive layout hardening:** Split large feature views into focused single-responsibility components under ~150 lines (`OrderDetailContent`, `OrderContinuePaymentCard`, `AdminOrdersFiltersBar`, `AdminOrdersTable`, `AdminOrderDetailBody`, `DashboardRangeControls`, `DashboardBreakdownSection`, `AdminTagRow`), widened `.toolbar` tablet layout (`640px` 2-col -> `1024px` 5-col) so date inputs never clip at `768px`, and wrapped long order GUIDs cleanly at `320px`.
  3. **Error-handling improvements:** Added `mapFieldErrors(['reason'])` parsing in `AdminCancelOrderDialog` submission hooks for 400 `ValidationProblemDetails`, and surfaced toast feedback when manual `"Refresh status"` fails after polling timeout.
  4. **Updated docs & verification:** Synced `README.md` and `docs/{architecture,deployment,decisions,backend-notes,qa-checklist,phase-status}.md` across all `16` production routes.
