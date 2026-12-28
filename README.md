# NŌRA & CO. | Motion edition

[Visit the live storefront](https://nora-department-store.vercel.app/)

## Deployment

Vercel builds the [GitHub repository](https://github.com/Anuhas12-cmd/nora-department-store) on pushes to `main`. The project runs `npm run build` and serves `dist/`. Each page has its own HTML entry, so direct links such as [Shop All](https://nora-department-store.vercel.app/shop.html) work on refresh.

Run `npm test`, `npm run format:check` and `npm run build` before pushing. After deployment, check the storefront and [checkout configuration](https://nora-department-store.vercel.app/api/payhere/config). The public demo should return `{"enabled":false}`.

The Vercel deployment uses order preview only. Its serverless checkout verifies prices and stock against DummyJSON. It does not collect payment or store orders. The PayHere Sandbox setup below applies to the standalone Node server with persistent storage.

## Project overview

NŌRA & CO. is a responsive storefront built with React, TypeScript and Vite. It uses DummyJSON for product data, Three.js for the homepage cuff and Lenis for desktop scrolling.

- Browse a paginated catalogue and view product photos, descriptions, prices, categories, stock and ratings.
- Search by keyword, clear the search, sort by price or title and filter by department, category, price, rating or availability.
- Save items, manage bag quantities and preview checkout.
- See loading feedback, retry failed requests and recover from empty search results.

## Project layout

| Folder                  | Contents                                                          |
| ----------------------- | ----------------------------------------------------------------- |
| `html/`                 | The 13 storefront documents and the shared opening in `partials/` |
| `src/pages/`            | React entry points matching the HTML filenames                    |
| `src/styles/`           | Shared styles and page styles                                     |
| `src/`                  | Storefront components, catalogue logic, hooks and animation code  |
| `public/`               | Images, icons and wordmarks                                       |
| `server/`               | Local production server and PayHere Sandbox integration           |
| `api/`                  | Vercel checkout preview functions                                 |
| `tests/` and `scripts/` | Automated tests, browser checks and performance measurements      |
| `docs/`                 | [Page editing guide](docs/PAGE-GUIDE.md)                          |

Vite serves `html/` as the site root. For example, edit `html/shop.html` and visit `/shop.html`. The build generates `dist/` and replaces it on the next build.

## Run locally

With Node.js 22.18+ installed, open the repository root and run the following commands.

```sh
npm ci
npm run build
npm start
```

Open http://127.0.0.1:4173/. Stop with Ctrl+C.

The monogram appears on page loads. Catalogue filters, sorting, pagination and direct #catalogue links skip it. Use ?intro=0 to bypass it. Click, tap or press Escape to dismiss it. The browser's reduced-motion preference disables movement in the intro, reveals, parallax and Lenis. The line is a decorative animation, not a download indicator.

## Develop and bundle Lenis

Run `npm ci` and `npm run dev` to work on the separate source pages. Run `npm run build` to bundle React and Lenis from the installed packages. Run `npm start` to serve the rebuilt dist folder.

The production build bundles Lenis locally. Review the active engine in DevTools with `document.documentElement.dataset.scrollEngine`. It shows `lenis` when the engine starts and `native` when it is inactive.

## Catalogue

Shop All, category listings and keyword results request 12 products at a time from DummyJSON using limit, skip, sortBy and order. Search uses `/products/search?q=...` for both the results page and the six suggestions shown after a short typing pause. Combined search filters operate on batches of matching records. Clearing the search restores the catalogue.

Product pages request `/products/{id}` directly. Recommendations load separately from the product's category. Departments and curated edits use catalogue batches of up to 100 products. The browser caches the complete catalogue for five minutes per session. Curated sections reference API IDs only. Checkout fetches current prices and stock independently. Campaign photography and the cuff animation are decorative.

## Adjust the motion

- Vite injects html/partials/opening.html into each page at the store-opening marker. The individual layouts remain editable.
- src/motion.ts controls the loading deadline, scroll smoothing, anchor links, dialog locking and viewport reveals. Touch scrolling stays native.
- src/styles/motion.css contains the monogram animation, curtain, product stagger and photo movement. Scroll-linked photo motion requires CSS view timeline support.
- src/lenis-cdn.ts is the loader for the CDN build only.
- src/Hero.tsx and src/StoreFooter.tsx retain the campaign carousel and responsive footer.

Run npm test for unit tests and npm run format:check for formatting. With the production server running and Chrome installed, run npm run test:browser for viewport and interaction checks, npm run test:cuff for desktop and mobile scrolling and fallback checks, or npm run audit:performance for timing samples. Set AUDIT_URL to override the default server origin, including the trailing slash.

## Cinematic edition

The separate pages share `src/styles/edition.css` and `src/motion.ts`. The homepage loads the Three.js study in `src/cuff.ts` as the visitor approaches it. The decorative gold cuff links to the jewellery collection. The image and link also serve as the fallback for reduced motion and unavailable WebGL. No film or video service is required.

The campaign carousel advances every 3.5 seconds. Department layouts and featured items are in `src/DepartmentHero.tsx`. The Most wanted carousel advances one position every 2.5 seconds while visible. It supports swipes, keyboard navigation with the arrows, and reduced motion. See src/FeaturedProducts.tsx.

## PayHere Sandbox checkout

Use Node 22.18+ with npm run build and npm start. Open http://127.0.0.1:4173/ and add a product to the bag. Preview order verifies prices and stock against DummyJSON on the server when PayHere is unconfigured. It does not send customer data to PayHere or mark the bag as paid. Use sample data throughout testing.

1. Register a sandbox merchant at https://sandbox.payhere.lk/ and obtain a sandbox Merchant ID and Merchant Secret for your test domain.
2. Copy server/payhere.env.example to .env.local beside package.json. Enter the ID, secret and public HTTPS origin for the Node server. Use the origin alone, without any path. Keep the secret out of VITE_ variables, client code and Git.
3. Serve the built site and /api/payhere/* on that origin using an HTTPS reverse proxy to the Node server. Use a writable, persistent home directory. Do not expose the Vite development server. Restart npm start after changing configuration.
4. The callback is /api/payhere/notify. PayHere must be able to reach this route. The gateway form is submitted only to https://sandbox.payhere.lk/pay/checkout. Check the payment in the sandbox dashboard and wait for the verified status on checkout.html. Browser redirects do not confirm payments.
5. Run npm test for local callback and order tests. Use PayHere sandbox test details for an end-to-end test.

Prices remain in USD. The test total includes delivery with no added fees. The default delivery country is editable. This is a sandbox integration only. The Node server keeps order IDs, line IDs and quantities, amounts, payment IDs and status in .nora-sandbox.sqlite in the server user's home directory. It does not store delivery details or fulfil orders.

PayHere documentation https://support.payhere.lk/api-&-mobile-sdk/checkout-api
