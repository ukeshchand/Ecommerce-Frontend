# API integration checklist

Every endpoint in section 8 of the Frontend API Guide (`/api/v1`), mapped to the screen that uses it.

**Testing status:** the API is at `https://shop.nexteratech.com.np/api/v1`. On 2026-12-23 only the six public GET endpoints marked ◐ were called directly (no data yet: 0 products, categories and banners), and CORS allows `http://localhost:5173`. **No authenticated endpoint has been exercised.** Every row has passed `eslint` and `vite build` only. Each row needs a manual check against the running backend before release; tick the box when it is done.

Auth column: **Public** sends no token, **Customer** sends only `customerToken`, **Admin** sends only `adminToken` (enforced in `src/api/client.js`).

| # | Endpoint | Method | Auth | Feature (where it is used) | Integration status | Testing status |
|---|---|---|---|---|---|---|
| 1 | `/home` | GET | Public | Home page (banners, categories, featured, latest) | Integrated | ◐ API returns 200 with the expected shape (2026-12-23); UI not yet checked |
| 2 | `/settings` | GET | Public | Header, footer, SEO, contact button, shipping info (SettingsContext) | Integrated | ◐ API returns 200 with the expected shape (2026-12-23); UI not yet checked |
| 3 | `/pages/:page` | GET | Public | About, Contact, Privacy policy, Terms pages (safe Markdown) | Integrated | ◐ API returns 200 with the expected shape (2026-12-23); UI not yet checked |
| 4 | `/categories` | GET | Public | Categories page, header/footer links, product filters | Integrated | ◐ API returns 200 with the expected shape (2026-12-23); UI not yet checked |
| 5 | `/categories/:slug` | GET | Public | Category detail page | Integrated | ☐ Pending live backend check |
| 6 | `/products` | GET | Public | Product listing, search, filters, sort, pagination (URL-backed) | Integrated | ◐ API returns 200 with the expected shape (2026-12-23); UI not yet checked |
| 7 | `/products/:slug` | GET | Public | Product detail page and related products | Integrated | ☐ Pending live backend check |
| 8 | `/banners` | GET | Public | Admin › Banners “Live on storefront” panel (homepage uses /home) | Integrated | ◐ API returns 200 with the expected shape (2026-12-23); UI not yet checked |
| 9 | `/auth/register` | POST | Public | Register page | Integrated | ☐ Pending live backend check |
| 10 | `/auth/login` | POST | Public | Login page (email or phone) | Integrated | ☐ Pending live backend check |
| 11 | `/auth/forgot-password` | POST | Public | Forgot password page | Integrated | ☐ Pending live backend check |
| 12 | `/auth/reset-password` | POST | Public | Reset password page (/reset-password?token=) | Integrated | ☐ Pending live backend check |
| 13 | `/auth/me` | GET | Customer | Session restore on load (AuthContext) | Integrated | ☐ Pending live backend check |
| 14 | `/auth/logout` | POST | Customer | Account menu › Log out | Integrated | ☐ Pending live backend check |
| 15 | `/auth/change-password` | POST | Customer | Account › Security (stores the new token) | Integrated | ☐ Pending live backend check |
| 16 | `/account/profile` | GET | Customer | Account › Profile | Integrated | ☐ Pending live backend check |
| 17 | `/account/profile` | PATCH | Customer | Account › Profile edit (changed fields only) | Integrated | ☐ Pending live backend check |
| 18 | `/account/addresses` | GET | Customer | Account › Addresses; checkout address picker | Integrated | ☐ Pending live backend check |
| 19 | `/account/addresses` | POST | Customer | Account › Addresses add; checkout “save this address” | Integrated | ☐ Pending live backend check |
| 20 | `/account/addresses/:id` | PATCH | Customer | Account › Addresses edit, set default | Integrated | ☐ Pending live backend check |
| 21 | `/account/addresses/:id` | DELETE | Customer | Account › Addresses delete | Integrated | ☐ Pending live backend check |
| 22 | `/cart` | GET | Customer | Cart (signed in) | Integrated | ☐ Pending live backend check |
| 23 | `/cart` | DELETE | Customer | Cart › Clear cart | Integrated | ☐ Pending live backend check |
| 24 | `/cart/items` | POST | Customer | Add to cart (product card, product page) | Integrated | ☐ Pending live backend check |
| 25 | `/cart/items/:productId` | PATCH | Customer | Cart quantity selector | Integrated | ☐ Pending live backend check |
| 26 | `/cart/items/:productId` | DELETE | Customer | Cart › Remove item | Integrated | ☐ Pending live backend check |
| 27 | `/cart/merge` | POST | Customer | Guest cart merged once after login/register | Integrated | ☐ Pending live backend check |
| 28 | `/checkout/preview` | GET | Customer | Checkout review (totals, canCheckout, issues) | Integrated | ☐ Pending live backend check |
| 29 | `/checkout` | POST | Customer | Place COD order (expectedTotal, PRICE_CHANGED handling) | Integrated | ☐ Pending live backend check |
| 30 | `/account/orders` | GET | Customer | Account › Orders (paginated, status filter) | Integrated | ☐ Pending live backend check |
| 31 | `/account/orders/:orderNumber` | GET | Customer | Order detail; order success page | Integrated | ☐ Pending live backend check |
| 32 | `/account/orders/:orderNumber/cancel` | POST | Customer | Order detail › Cancel (when canCancel) | Integrated | ☐ Pending live backend check |
| 33 | `/admin/auth/login` | POST | Public | Admin login | Integrated | ☐ Pending live backend check |
| 34 | `/admin/auth/forgot-password` | POST | Public | Admin forgot password | Integrated | ☐ Pending live backend check |
| 35 | `/admin/auth/reset-password` | POST | Public | Admin reset password (/admin/reset-password?token=) | Integrated | ☐ Pending live backend check |
| 36 | `/admin/auth/me` | GET | Admin | Admin session restore; Admin profile | Integrated | ☐ Pending live backend check |
| 37 | `/admin/auth/me` | PATCH | Admin | Admin profile edit | Integrated | ☐ Pending live backend check |
| 38 | `/admin/auth/change-password` | POST | Admin | Admin profile › Change password | Integrated | ☐ Pending live backend check |
| 39 | `/admin/auth/logout` | POST | Admin | Admin sidebar › Log out | Integrated | ☐ Pending live backend check |
| 40 | `/admin/dashboard` | GET | Admin | Dashboard summary cards, status overview, recent lists | Integrated | ☐ Pending live backend check |
| 41 | `/admin/dashboard/sales` | GET | Admin | Dashboard sales chart (7–365 days, table view) | Integrated | ☐ Pending live backend check |
| 42 | `/admin/categories` | GET | Admin | Categories table; category options in product forms | Integrated | ☐ Pending live backend check |
| 43 | `/admin/categories` | POST | Admin | Categories › New (multipart image) | Integrated | ☐ Pending live backend check |
| 44 | `/admin/categories/:id` | GET | Admin | Categories › Edit (fresh load) | Integrated | ☐ Pending live backend check |
| 45 | `/admin/categories/:id` | PATCH | Admin | Categories › Edit save (multipart) | Integrated | ☐ Pending live backend check |
| 46 | `/admin/categories/:id/status` | PATCH | Admin | Categories › Active toggle | Integrated | ☐ Pending live backend check |
| 47 | `/admin/categories/:id/image` | DELETE | Admin | Categories › Remove image | Integrated | ☐ Pending live backend check |
| 48 | `/admin/categories/:id` | DELETE | Admin | Categories › Delete (CATEGORY_NOT_EMPTY handled) | Integrated | ☐ Pending live backend check |
| 49 | `/admin/products` | GET | Admin | Products table (search, filters, sort, pagination) | Integrated | ☐ Pending live backend check |
| 50 | `/admin/products` | POST | Admin | Products › New (multipart, images + alt texts) | Integrated | ☐ Pending live backend check |
| 51 | `/admin/products/:id` | GET | Admin | Product edit page; images manager | Integrated | ☐ Pending live backend check |
| 52 | `/admin/products/:id` | PATCH | Admin | Product edit › Details (diff only; never stock/images) | Integrated | ☐ Pending live backend check |
| 53 | `/admin/products/:id` | DELETE | Admin | Products › Delete | Integrated | ☐ Pending live backend check |
| 54 | `/admin/products/:id/status` | PATCH | Admin | Products table and edit page › Active toggle | Integrated | ☐ Pending live backend check |
| 55 | `/admin/products/:id/featured` | PATCH | Admin | Products table and edit page › Featured toggle | Integrated | ☐ Pending live backend check |
| 56 | `/admin/products/:id/stock` | PATCH | Admin | Stock dialog / form (set or adjust) | Integrated | ☐ Pending live backend check |
| 57 | `/admin/products/:id/images` | POST | Admin | Images manager › Upload (max 10 total) | Integrated | ☐ Pending live backend check |
| 58 | `/admin/products/:id/images/:imageId` | PATCH | Admin | Images manager › Alt text, reorder | Integrated | ☐ Pending live backend check |
| 59 | `/admin/products/:id/images/:imageId` | DELETE | Admin | Images manager › Delete | Integrated | ☐ Pending live backend check |
| 60 | `/admin/orders` | GET | Admin | Orders table (filters, search, pagination) | Integrated | ☐ Pending live backend check |
| 61 | `/admin/orders/:id` | GET | Admin | Order detail page | Integrated | ☐ Pending live backend check |
| 62 | `/admin/orders/:id/invoice` | GET | Admin | Order detail › Invoice (sandboxed iframe, print) | Integrated | ☐ Pending live backend check |
| 63 | `/admin/orders/:id/status` | PATCH | Admin | Order detail › Status panel (allowedTransitions) | Integrated | ☐ Pending live backend check |
| 64 | `/admin/orders/:id/cancel` | POST | Admin | Order detail › Cancel (reason required) | Integrated | ☐ Pending live backend check |
| 65 | `/admin/orders/:id/delivery` | PATCH | Admin | Order detail › Delivery panel | Integrated | ☐ Pending live backend check |
| 66 | `/admin/orders/:id/payment` | GET | Admin | Order detail › Payment panel | Integrated | ☐ Pending live backend check |
| 67 | `/admin/orders/:id/payment` | PATCH | Admin | Order detail › Payment status update | Integrated | ☐ Pending live backend check |
| 68 | `/admin/payments` | GET | Admin | Payments page | Integrated | ☐ Pending live backend check |
| 69 | `/admin/customers` | GET | Admin | Customers table | Integrated | ☐ Pending live backend check |
| 70 | `/admin/customers/:id` | GET | Admin | Customer detail page | Integrated | ☐ Pending live backend check |
| 71 | `/admin/customers/:id/orders` | GET | Admin | Customer detail › Orders | Integrated | ☐ Pending live backend check |
| 72 | `/admin/customers/:id/status` | PATCH | Admin | Customers › Block / unblock | Integrated | ☐ Pending live backend check |
| 73 | `/admin/banners` | GET | Admin | Banners list | Integrated | ☐ Pending live backend check |
| 74 | `/admin/banners` | POST | Admin | Banners › New (multipart image) | Integrated | ☐ Pending live backend check |
| 75 | `/admin/banners/:id` | GET | Admin | Banners › Edit (fresh load) | Integrated | ☐ Pending live backend check |
| 76 | `/admin/banners/:id` | PATCH | Admin | Banners › Edit save (changed fields only) | Integrated | ☐ Pending live backend check |
| 77 | `/admin/banners/:id` | DELETE | Admin | Banners › Delete | Integrated | ☐ Pending live backend check |
| 78 | `/admin/settings` | GET | Admin | Store settings page | Integrated | ☐ Pending live backend check |
| 79 | `/admin/settings/:group` | PATCH | Admin | Store settings tabs (changed known fields only) | Integrated | ☐ Pending live backend check |
| 80 | `/admin/settings/logo` | POST | Admin | Store settings › Logo upload | Integrated | ☐ Pending live backend check |
| 81 | `/admin/settings/logo` | DELETE | Admin | Store settings › Remove logo | Integrated | ☐ Pending live backend check |

## Outside `/api/v1`

| Endpoint | Method | Use in the frontend | Integration status | Testing status |
|---|---|---|---|---|
| `/health` | GET | Not called by the app. Use it for uptime monitoring of the API host. | Not needed in UI | ☐ Pending |
| `/sitemap.xml` | GET | Served by the backend. The routes it assumes (`/`, `/products`, `/products/:slug`, `/categories/:slug`, `/about`, `/contact`, `/privacy-policy`, `/terms`) all exist in the app. | Routes match | ☐ Pending |
| `/uploads/...` | GET | Images are shown only from the `url` / `imageUrl` the API returns; paths are never built by hand. | Integrated | ☐ Pending |

## Live verification checklist

Run these against the real backend in addition to the per-row checks above:

- [ ] CORS: the frontend origin is in the backend `FRONTEND_URL` / `ADMIN_URL` / `CORS_ORIGINS`.
- [ ] Customer and admin can be signed in at the same time in one browser without affecting each other.
- [ ] An expired or revoked customer token clears only the customer session (and the reverse for admin).
- [ ] A blocked customer (`ACCOUNT_DISABLED`) sees the message and is signed out.
- [ ] Guest cart merges once after login; adjustment notices appear for capped or unavailable items.
- [ ] Checkout with a changed price shows `PRICE_CHANGED` and refreshes the review instead of ordering.
- [ ] Reset-password emails open `/reset-password?token=…` and `/admin/reset-password?token=…`.
- [ ] Product create with images, then upload / reorder / delete images up to the 10-image limit.
- [ ] Settings save sends only changed fields; logo upload and removal update the header.
- [ ] Invoice opens and prints from the order detail page.
