import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const base = process.env.AUDIT_URL || 'http://127.0.0.1:4173/'
for (const mode of ['desktop', 'mobile', 'disabled', 'reduced']) {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: [mode === 'disabled' ? '--disable-webgl' : '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({
      viewport: { width: mode === 'desktop' ? 1280 : 390, height: 800 },
      reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference',
    })
    const errors = []
    const chunks = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('request', (request) => {
      if (/\/assets\/(three-|cuff-).*\.js/.test(request.url())) chunks.push(request.url())
    })
    await page.goto(base + '?intro=0', { waitUntil: 'domcontentloaded' })
    const story = page.locator('.cuff-story')
    await story.evaluate((el) => el.scrollIntoView())
    if (mode === 'disabled' || mode === 'reduced') {
      await page.waitForSelector('.fallback .cuff-art img')
      assert.deepEqual(chunks, [])
    } else {
      await page.waitForSelector('.rendered canvas')
      for (const progress of [0, 0.5, 1]) {
        await story.evaluate(
          (el, t) =>
            window.scrollTo(
              0,
              el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) * t,
            ),
          progress,
        )
        await page.waitForFunction(
          (t) =>
            Math.abs(
              parseFloat(
                document.querySelector('.cuff-frame').style.getPropertyValue('--progress'),
              ) - t,
            ) < 0.02,
          progress,
        )
        const left = await page.locator('.cuff-art').evaluate((el) => parseFloat(el.style.left))
        assert(Math.abs(left - (mode === 'mobile' ? 50 : 73 - 46 * progress)) < 2)
      }
      assert.equal(await page.locator('.cuff-offer').evaluate((el) => el.inert), false)
    }
    await page.locator('.cuff-offer a').click()
    await page.waitForSelector('#product-list .card')
    assert.equal(new URL(page.url()).searchParams.get('cat'), 'womens-jewellery')
    assert.deepEqual(errors, [])
    console.log(mode, 'passed', chunks.length, '3D chunks')
  } finally {
    await browser.close()
  }
}
