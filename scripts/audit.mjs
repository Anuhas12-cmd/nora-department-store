import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'
const url = process.env.AUDIT_URL || 'http://127.0.0.1:4173/'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const results = []
try {
  for (const mobile of [true, false])
    for (const name of ['index', 'men']) {
      if (
        process.env.AUDIT_CASE &&
        process.env.AUDIT_CASE !== (mobile ? 'mobile-' : 'desktop-') + name
      )
        continue
      for (let run = 0; run < 3; run++) {
        const page = await browser.newPage({
          viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
          isMobile: mobile,
          hasTouch: mobile,
          deviceScaleFactor: mobile ? 2 : 1,
        })
        const cdp = await page.context().newCDPSession(page)
        await cdp.send('Network.enable')
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
        await cdp.send('Network.setBlockedURLs', { urls: ['*dummyjson.com*'] })
        if (mobile) {
          await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
          await cdp.send('Network.emulateNetworkConditions', {
            offline: false,
            latency: 75,
            downloadThroughput: 500000,
            uploadThroughput: 250000,
          })
        }
        await page.addInitScript(() => {
          window.stats = { lcp: 0, cls: 0, unlocked: 0, blocking: 0 }
          for (const type of ['largest-contentful-paint', 'layout-shift', 'longtask']) {
            new PerformanceObserver((list) => {
              for (const e of list.getEntries()) {
                if (type === 'largest-contentful-paint') stats.lcp = Math.round(e.startTime)
                if (type === 'layout-shift' && !e.hadRecentInput) stats.cls += e.value
                if (type === 'longtask') stats.blocking += Math.max(0, e.duration - 50)
              }
            }).observe({ type, buffered: true })
          }
          new MutationObserver(() => {
            if (!document.documentElement.hasAttribute('data-intro') && !stats.unlocked)
              stats.unlocked = Math.round(performance.now())
          }).observe(document, { subtree: true, attributeFilter: ['data-intro'] })
        })
        await page.goto(url + name + '.html', { waitUntil: 'domcontentloaded' })
        await page.waitForSelector(name === 'index' ? '.heroText' : '.cover-copy')
        await page.waitForTimeout(4400)
        const data = await page.evaluate(() => ({
          ...stats,
          cls: +stats.cls.toFixed(4),
          kb: Math.round(
            performance
              .getEntriesByType('resource')
              .filter((e) => e.name.startsWith(location.origin) && e.startTime < 3500)
              .reduce((sum, e) => sum + e.encodedBodySize, 0) / 1000,
          ),
        }))
        if (name === 'men') {
          await page.waitForSelector('.department-cover')
          data.scrollMs = await page.evaluate(async () => {
            const target = document.querySelector('.department-cover')
            const height = innerHeight * 0.99
            const start = performance.now()
            for (let i = 0; i <= 40; i++) {
              scrollTo(0, target.offsetTop + (height * i) / 40)
              await new Promise(requestAnimationFrame)
            }
            return Math.round((performance.now() - start) / 41)
          })
        }
        const row = { name, mobile, run, ...data }
        console.log(JSON.stringify(row))
        results.push(row)
        await page.close()
      }
    }
} finally {
  await browser.close()
}
if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(results, null, 2))
