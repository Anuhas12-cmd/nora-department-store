# NŌRA & CO. | Separate page source

Open this extracted folder in VS Code. Edit the HTML documents at the top level. The dist directory contains generated production files and is replaced when you build.

## See the site

With Node.js 22.18 or newer, run `npm ci`, `npm run build` and `npm start`. Visit http://127.0.0.1:4173/accessories.html to see the generated production build.

## Edit the site

Run `npm ci` once, then `npm run dev`. Open the address Vite prints. Edit the department hero copy in src/DepartmentHero.tsx.

Run `npm test` for the catalogue and page structure tests. Run `npm run build` after editing to update the production copy. If Vite cannot read parent directories, use `npx tsc --noEmit` followed by `npx vite build --configLoader runner` and use the included server.

## Where changes belong

Each HTML document controls its main content. React fills the named interactive sections using portals. Keep the IDs of those sections when moving them. Shared header and footer content comes from React.

| Files                                                                       | What to edit                                                                  |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| accessories.html, beauty.html, living.html, men.html, tech.html, women.html | Department containers, category links, sort menus, empty results and layout   |
| src/pages/accessories.tsx and the other five department components          | Featured IDs and department selection                                         |
| index.html and src/pages/index.tsx                                          | Home sections, image interactions, arrivals and trending products             |
| src/FeaturedProducts.tsx                                                    | Most wanted product order, timing and interactions                            |
| src/phone.css                                                               | Phone layout and interactive controls                                         |
| src/useCatalogue.ts                                                         | Catalogue requests, caching and filter history                                |
| checkout.html and src/pages/checkout.tsx                                    | Order summary, delivery and PayHere Sandbox                                   |
| src/Hero.tsx                                                                | Campaign photography, collection links, swipe controls and product quick view |
| shop.html and search.html                                                   | Catalogue navigation and search form                                          |
| src/pages/shop.tsx and src/pages/search.tsx                                 | Collection and query handling                                                 |
| bag.html and src/pages/bag.tsx                                              | Bag layout, quantity controls and subtotal                                    |
| wishlist.html and src/pages/wishlist.tsx                                    | Saved items and empty state                                                   |
| product.html and src/pages/product.tsx                                      | Product detail sections and recommendations                                   |
| src/Listing.tsx                                                             | Common filtering, sort, result counts and pagination                          |
| src/store.ts                                                                | Header, dialogs, product cards, shared shopping state and data loading        |
| src/catalog.ts                                                              | API client, collection IDs, prices and categories                             |
| src/style.css                                                               | Layout, colours, responsive styling and wordmark masks                        |
| src/StoreFooter.tsx                                                         | Shared footer actions and links                                               |

DummyJSON supplies the entire product catalogue. Local campaign photography and the 3D cuff illustrate the collections. The wishlist and bag use browser storage. Checkout supports local order previews and PayHere Sandbox. See README.md for configuration.

The HTML pages use the React entries in `src/pages/*.tsx`. Vite inserts src/opening.html for normal navigation. Filters update in place. Department changes from the filter panel use the #catalogue anchor to skip the opening. Its timing is in `src/motion.ts` and its styling is in `src/motion.css`.
