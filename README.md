<<<<<<< HEAD
﻿# Labung Agro & Cold Store: storefront and admin frontend

React single-page app for the store's customers and its admin team. It talks only to the backend REST API at `/api/v1`, as described in the Frontend API Guide.

- **Storefront:** home, product catalog with search, filters and sorting, categories, product detail, cart (guest and signed in), Cash on Delivery checkout, customer account (profile, addresses, orders, password), and content pages.
- **Admin dashboard** (`/admin`): sales dashboard, categories, products (stock, images, visibility), orders (status, delivery, payment, invoice), payments, customers, banners and store settings.

Every endpoint in the guide is wired to a screen. See [docs/API_INTEGRATION_CHECKLIST.md](docs/API_INTEGRATION_CHECKLIST.md) for the endpoint-by-endpoint map and the live-testing status.

## Requirements

- Node.js 20 or newer
- The backend API running and reachable. Its CORS settings (`FRONTEND_URL`, `ADMIN_URL`, `CORS_ORIGINS`) must include the frontend's origin.

## Local setup

```bash
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev                 # http://localhost:5173
```

| Variable        | Required | Example                          | Purpose                                               |
| --------------- | -------- | -------------------------------- | ----------------------------------------------------- |
| `VITE_API_URL`  | Yes      | `https://shop.nexteratech.com.np/api/v1` | API base URL including `/api/v1`, no trailing slash   |
| `VITE_APP_NAME` | No       | `Labung Agro & Cold Store`       | Store name shown until `GET /settings` loads          |

Vite inlines `VITE_*` values into the JavaScript at build time. Anyone can read them, so never put secrets in them.

### Scripts

| Command           | What it does                         |
| ----------------- | ------------------------------------ |
| `npm run dev`     | Development server with hot reload   |
| `npm run build`   | Production build into `dist/`        |
| `npm run preview` | Serve the built `dist/` locally      |
| `npx eslint src`  | Lint the frontend source             |

## Production build and deployment

1. Copy `.env.production.example` to `.env.production` and set `VITE_API_URL` to the public **HTTPS** API URL.
2. Run `npm run build`. Rebuild whenever an env value changes.
3. Serve `dist/` from any static host or CDN.
4. **Configure the SPA fallback.** Every unknown path must return `index.html`, or deep links such as `/products/x`, `/reset-password?token=…` and `/admin/orders/…` return 404. For nginx:

   ```nginx
   location / {
     try_files $uri $uri/ /index.html;
   }
   location /assets/ {
     expires 1y;
     add_header Cache-Control "public, immutable";
   }
   ```

   On Netlify, use `/* /index.html 200` in `_redirects`. On Vercel, add a rewrite of `/(.*)` to `/index.html`.
5. Add the deployed origin to the backend's CORS settings. Password-reset emails link to `{FRONTEND_URL}/reset-password` and `{ADMIN_URL}/reset-password`. With the default `ADMIN_URL`, the admin link is `/admin/reset-password`. Both routes exist here.
6. Recommended response headers: a Content-Security-Policy that allows `connect-src` and `img-src` for the API origin, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin`.

Admin pages include `noindex`. Admin code loads in its own lazy chunks, so shoppers never download it.

## Architecture

```text
src/
  api/
    client.js        single fetch client: base URL, JSON/FormData, errors, auth scope, GET de-duplication
    tokens.js        separate customer and admin token storage
    endpoints.js     every API path in one place
    storefront/      catalog, customer auth, account, cart, checkout
    admin/           admin auth, dashboard, categories, products, orders, payments, customers, banners, settings
  context/           Toast, Settings, customer Auth, Cart, AdminAuth providers
  hooks/             useApiQuery (cached queries), useAction (mutations), URL filters, catalog helpers
  components/        common UI, forms, layout, product, admin building blocks
  layouts/           MainLayout (storefront), AdminRoot and AdminLayout
  pages/             storefront pages, pages/account/*, pages/admin/*
  routes/            lazy-loaded route tree
  utils/             money/date formatting, validation, error mapping, safe redirects
```

No new dependencies were added. Data fetching uses a small built-in cache (`useApiQuery`) with request de-duplication and abort-on-unmount. Markdown from the API is rendered by a small built-in parser that builds React elements.

### Authentication and token handling

- The app keeps two independent sessions: `customerToken` and `adminToken`. Each API call declares its scope (`auth: 'customer' | 'admin'`). The client attaches **only** that scope's token, so a customer token never reaches an admin endpoint, and the reverse. Public calls send no token.
- A `401` clears **only** the session of the scope that made the call, then redirects to that scope's login page. `ACCOUNT_DISABLED` shows a "blocked account" message and signs the user out.
- Changing a password returns a new token, which replaces the old one, because the backend revokes the old token.
- Post-login redirects accept only same-site paths, which prevents open redirects.

**Limitation:** the tokens are stored in `localStorage`, because the API returns bearer tokens in the response body. `localStorage` can be read by any JavaScript running on the page. A cross-site scripting bug, or a compromised third-party script, could steal a token. This is **not** equivalent to `HttpOnly` cookie protection. The app reduces this risk as follows:

- It never renders raw HTML from the API. There is no `dangerouslySetInnerHTML`.
- Markdown is converted into React elements, with links limited to `http(s)`, `mailto`, `tel` and relative URLs.
- The admin invoice is shown in a sandboxed iframe that cannot run scripts.
- No third-party scripts are loaded.

Moving to `HttpOnly`, `Secure`, `SameSite` cookies would require backend changes, and is recommended if the threat model calls for it. Deploy a strict CSP as well.

### Business rules the UI follows

- **Money:** amounts are NPR decimal strings. They are displayed as given and never recalculated with floating point. Comparisons and the guest-cart estimate use integer paisa. The server's `price`, totals, `expectedTotal` and `canCheckout` are always authoritative.
- **Payment:** Cash on Delivery is the only method. The UI offers no other payment methods.
- **Orders:** the status buttons come from `allowedTransitions`. Cancel buttons appear only when `canCancel` is true. An admin cancel requires a reason.
- **Products:** the general update (`PATCH /admin/products/:id`) sends only changed detail fields. It never sends `stockQuantity` or images. Stock and images have their own endpoints and screens.
- **Settings:** each group sends only changed, known fields. The logo uses its own upload and delete endpoints.
- **Uploads:** files are sent as `FormData`, and the browser sets `Content-Type` itself. File type and size are checked before upload.
- **Limits:** at most 10 addresses per customer, 10 images per product, and a page size of 100.
- **Forms:** input is validated on the client, and server `VALIDATION_ERROR` details are mapped onto the matching fields. Submit buttons are disabled while a request runs, which prevents double submits.

## Related folders

- `server/` contains an **older Express backend** from an earlier version of this project, using `/api` routes, kg pricing and online payment gateways. The current frontend **does not use it**. It was left untouched, and it can be removed once the new backend is confirmed as the only API.
- `src/pages/FarmPage.jsx` and `src/pages/QualityPage.jsx` are static marketing pages (`/our-farm`, `/quality-hygiene`) kept from the earlier site. Their copy is hard-coded, not loaded from the API.

## Testing status

This frontend passes `eslint` and `vite build`. **It has not yet been tested against a running backend**, because the API was not reachable during development. Follow the live verification list in [docs/API_INTEGRATION_CHECKLIST.md](docs/API_INTEGRATION_CHECKLIST.md) before release.
=======
# Ecommerce-Frontend
>>>>>>> 1280520d97c6a0a0a5ca6eb9bf881023d78b03fc
