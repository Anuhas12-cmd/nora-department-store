# Storefront performance

Historical measurements from the mixed catalogue. The DummyJSON-only storefront now requires the API for product displays.

Each cell shows the original median → revised median across three cold Chrome loads. Times are milliseconds. Lower values are better.

| Page           | Intro unlock | Largest paint |   Layout shifts | Long task excess | Resources (kB) |
| -------------- | -----------: | ------------: | --------------: | ---------------: | -------------: |
| Phone · Home   |  2410 → 1640 |   2396 → 1544 | 1.0002 → 0.0005 |        544 → 626 |    2311 → 1831 |
| Phone · Men    |  3749 → 2518 |   5556 → 2524 | 0.2615 → 0.0051 |       1428 → 524 |    1875 → 1090 |
| Desktop · Home |   1034 → 776 |     208 → 444 | 0.6294 → 0.0024 |          95 → 68 |    2312 → 1797 |
| Desktop · Men  |    735 → 491 |     460 → 416 | 0.2237 → 0.0027 |         340 → 52 |    1875 → 1098 |

## What changed

The layout reserves space for the main photos while React loads. The server compresses text assets, the catalogue loads on demand and department pages no longer initialize WebGL. On phones the home cuff starts loading 480 pixels before reaching the viewport. The separate Three.js chunk is about 541 kB minified, 135 kB compressed. The initial load test does not measure the cost of scrolling through the cuff.

Phone homepage long task excess increased by 82 ms. Desktop homepage largest paint increased in this sample even though the intro unlocked earlier. These are local timings with a small sample. Asset and rendering order can change which element counts as the largest paint.

## Method and limits

Run npm run build, start the production server with npm start and run npm run audit:performance in another terminal with Chrome installed. The script uses AUDIT_URL if set. Set AUDIT_CASE to mobile-index to repeat the phone homepage run separately, as done after adjusting the cuff preload distance.

Chrome ran headless with its cache disabled and DummyJSON blocked to isolate local work. The phone simulation used 390 × 844 pixels, 2× pixel density, 4× CPU slowdown, 75 ms latency and 4 Mbps download. Desktop used 1280 × 800 with no throttling. Results exclude live API latency and physical device testing.

Intro unlock measures when the page removes its interaction lock. Largest paint is the last observed LCP candidate during the sample. Layout shifts sum scores without recent input. Long task excess sums time above 50 ms per long task. Neither is a Lighthouse score. Resources count completed same-origin resource bodies started in the first 3.5 seconds, excluding the document and headers. Sampling ends 4.4 seconds after the hero appears.
