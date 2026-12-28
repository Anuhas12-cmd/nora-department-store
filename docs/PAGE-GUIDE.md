# NŌRA & CO. | Separate page source

Open the repository root in VS Code. Edit the pages inside the html folder. All paths below are relative to the repository root. The dist directory contains generated production files and is replaced when you build.

## See the site

With Node.js 22.18 or newer, run `npm ci`, `npm run build` and `npm start`. Visit http://127.0.0.1:4173/accessories.html to see the generated production build.

## Edit the site

Run `npm ci` once, then `npm run dev`. Open the address Vite prints. Edit the department hero copy in src/DepartmentHero.tsx.

Run `npm test` for the catalogue and page structure tests. Run `npm run build` after editing to update the production copy. If Vite cannot read parent directories, use `npx tsc --noEmit` followed by `npx vite build --configLoader runner` and use the included server.

## Where changes belong

Each HTML document controls its main content. React fills the named interactive sections using portals. Keep the IDs of those sections when moving them. Shared header and footer content comes from React.

| Files                                                                                                     | What to edit                                                                  |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| html/accessories.html, html/beauty.html, html/living.html, html/men.html, html/tech.html, html/women.html | Department containers, category links, sort menus, empty results and layout   |
| src/pages/accessories.tsx and the other five department components                                        | Featured IDs and department selection                                         |
| html/index.html and src/pages/index.tsx                                                                   | Home sections, image interactions, arrivals and trending products             |
| src/FeaturedProducts.tsx                                                                                  | Most wanted product order, timing and interactions                            |
| src/styles/phone.css                                                                                      | Phone layout and interactive controls                                         |
| src/useCatalogue.ts                                                                                       | Catalogue requests, caching and filter history                                |
| html/checkout.html and src/pages/checkout.tsx                                                             | Order summary, delivery and PayHere Sandbox                                   |
| src/Hero.tsx                                                                                              | Campaign photography, collection links, swipe controls and product quick view |
| html/shop.html and html/search.html                                                                       | Catalogue navigation and search form                                          |
| src/pages/shop.tsx and src/pages/search.tsx                                                               | Collection and query handling                                                 |
| html/bag.html and src/pages/bag.tsx                                                                       | Bag layout, quantity controls and subtotal                                    |
| html/wishlist.html and src/pages/wishlist.tsx                                                             | Saved items and empty state                                                   |
| html/product.html and src/pages/product.tsx                                                               | Product detail sections and recommendations                                   |
| src/Listing.tsx                                                                                           | Common filtering, sort, result counts and pagination                          |
| src/store.ts                                                                                              | Header, dialogs, product cards, shared shopping state and data loading        |
| src/catalog.ts                                                                                            | API client, collection IDs, prices and categories                             |
| src/styles/style.css                                                                                      | Layout, colours, responsive styling and wordmark masks                        |
| src/StoreFooter.tsx                                                                                       | Shared footer actions and links                                               |

DummyJSON supplies the entire product catalogue. Local campaign photography and the 3D cuff illustrate the collections. The wishlist and bag use browser storage. Checkout supports local order previews and PayHere Sandbox. See [the README](../README.md) for configuration.

The HTML pages use the React entries in `src/pages/*.tsx`. Vite inserts html/partials/opening.html for normal navigation. Filters update in place. Department changes from the filter panel use the #catalogue anchor to skip the opening. Its timing is in `src/motion.ts` and its styling is in `src/styles/motion.css`.
