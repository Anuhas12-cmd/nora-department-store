import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
const base = process.env.AUDIT_URL || 'http://127.0.0.1:4173/'
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-webgl'] })
try {
  for (const width of [320, 390, 430, 1280]) {
    const p = await browser.newPage({
      viewport: { width, height: 800 },
      isMobile: width < 760,
      hasTouch: width < 760,
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(7000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))

    const visit = async (file) => {
      await p.goto(base + file, { waitUntil: 'domcontentloaded' })
      await p.waitForSelector('header button')
      await p.waitForSelector('html:not([data-intro])')
      await p.evaluate(() => document.fonts.ready)
      if (await p.locator('#campaigns').count()) await p.waitForSelector('#trend-controls button')
      if (await p.locator('#catalogue-status').count())
        await p.waitForSelector('#result-count:not(:empty)')
      if (await p.locator('#product-details').count()) await p.waitForSelector('.info h1')
      assert.equal(await p.locator('.card img:not([src^="https://cdn.dummyjson.com/"])').count(), 0)
    }
    for (const file of readdirSync('html').filter((f) => f.endsWith('.html'))) {
      await visit(file)
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        file + ' overflow at ' + width,
      )
      assert.equal(await p.locator('header a[href$="#arrivals"]').count(), 0)
      assert.equal(
        await p.locator('header').evaluate((el) => getComputedStyle(el, '::after').content),
        'none',
      )
      assert.equal(await p.locator('#department-hero canvas').count(), 0)
      if (await p.locator('#department-hero').count())
        assert(
          await p.locator('.department-cover').evaluate((el) => el.offsetHeight >= innerHeight - 1),
        )
      assert.equal(await p.locator('[aria-label=Breadcrumb], .crumb, #product-category').count(), 0)
    }
    await visit('women.html')
    await p.locator('.navsearch').click()
    const query = p.locator('dialog.search input')
    assert(await query.evaluate((el) => document.activeElement === el))
    const suggestions = p.waitForResponse(
      (r) => r.url().includes('/products/search?q=phone&limit=6') && r.ok(),
    )
    await query.fill('phone')
    await suggestions
    await p.locator('dialog .suggest').first().waitFor()
    await query.fill('zzzzmissing')
    await p.getByText('No matches. Try another keyword.').waitFor()
    await query.fill('')
    await p.locator('dialog .suggest').nth(12).waitFor({ state: 'attached' })
    assert((await p.locator('dialog .suggest').count()) > 12)
    await p.keyboard.press('Escape')
    await p.locator('.navbag').click()
    await p.locator('.shopping-empty').waitFor()
    await p.locator('dialog.bag .close').click()
    await p.locator('.cover-browse').click()
    await p.waitForURL('**/women.html#catalogue')
    await p.evaluate(() => scrollTo(0, 0))
    await p.waitForSelector('html:not([data-nav])')
    await p.locator('.navbutton').click()
    const menu = p.locator('dialog.menu')
    assert.equal(await menu.locator('.directory-heading').count(), 6)
    const accessories = menu.getByRole('button', { name: 'Accessories categories' })
    if (width < 760) await accessories.tap()
    else await accessories.click()
    assert.equal(
      await menu.locator('#menu-Accessories a').first().getAttribute('href'),
      './accessories.html?cat=womens-jewellery#catalogue',
    )
    assert.equal(await menu.locator('.directory-art img').getAttribute('data-photo'), 'leather')
    assert(await menu.evaluate((el) => el.scrollWidth <= innerWidth))
    if (width < 760) await menu.locator('.close').tap()
    else await p.keyboard.press('Escape')
    await menu.waitFor({ state: 'hidden' })
    await p.locator('.navbutton').evaluate((el) => el.blur())
    await p.evaluate(() => scrollTo(0, 950))
    await p.waitForFunction(
      () => document.querySelector('.store-nav').getBoundingClientRect().bottom <= 1,
    )
    await p.evaluate(() => scrollBy(0, -100))
    await p.waitForFunction(
      () => document.querySelector('.store-nav').getBoundingClientRect().top === 0,
    )
    if (width <= 760)
      assert(
        await p.evaluate(
          () =>
            document.querySelector('.bar').getBoundingClientRect().top >=
            document.querySelector('.store-nav').offsetHeight,
        ),
      )
    await p.evaluate(() => scrollTo(0, 0))
    await p.waitForSelector('html:not([data-nav])')
    await p.evaluate(() => {
      window.intros = 0
      new MutationObserver(() => window.intros++).observe(document.documentElement, {
        attributeFilter: ['data-intro'],
      })
    })
    await p.locator('.category-links a').nth(1).click()
    assert(p.url().includes('cat='))
    await p.locator('#sort-products').selectOption({ index: 1 })
    await p.locator('#open-filters').click()
    await p.locator('dialog input[type=checkbox]').first().check()
    await p.locator('dialog .primary').click()
    assert(p.url().includes('stock='))
    await p.locator('#active-filters .line').click()
    await p.goBack()
    await p.waitForSelector('#active-filters button')
    assert.equal(await p.evaluate(() => window.intros), 0)

    if (width === 390) {
      await p.addInitScript(() => {
        window.sawIntro = false
        new MutationObserver((records) => {
          if (records.length) window.sawIntro = true
        }).observe(document, { subtree: true, attributeFilter: ['data-intro'] })
      })
      await p.locator('#open-filters').click()
      await p.locator('dialog select').first().selectOption('Men')
      await p.locator('dialog .primary').click()
      await p.waitForURL('**/men.html*#catalogue')
      await p.waitForSelector('#product-list .card')
      assert.equal(await p.evaluate(() => window.sawIntro), false)
      const search = p.waitForResponse(
        (r) => r.url().includes('/products/search?q=phone&limit=12') && r.ok(),
      )
      await visit('search.html?q=phone')
      const { products, total } = await (await search).json()
      assert.equal(await p.locator('#result-count').innerText(), total + ' products')
      const target = 'https://dummyjson.com/products/' + products[0].id
      await p.route(target, (route) => route.abort(), { times: 1 })
      await p.locator('#product-list .card a').first().click()
      const detail = p.waitForResponse((r) => r.url() === target && r.ok())
      await p.getByText('Retry', { exact: true }).click()
      const item = await (await detail).json()
      await p.waitForSelector('.info h1')
      assert.equal(await p.locator('.info h1').textContent(), item.title)
      await p.waitForSelector('#recommendations .card')
      assert.equal(await p.locator('#recommendations a[href$="id=' + item.id + '"]').count(), 0)
      await visit('search.html?q=zzzzmissing')
      await p.waitForSelector('#empty-results:not([hidden])')
      await p.locator('#query').fill('')
      await p.waitForSelector('#product-list .card')
      assert.equal(await p.locator('#product-list .card').count(), 12)
      const nextPage = p.waitForResponse(
        (response) => response.url().includes('/products?limit=12&skip=12') && response.ok(),
      )
      await p.locator('#pagination button').last().click()
      await nextPage
      await p.waitForFunction(() =>
        document.querySelector('#pagination').textContent.includes('2 /'),
      )
      assert(p.url().includes('page=2'))
    }
    await visit('index.html')
    assert.equal(await p.locator('.beauty-story > img').isVisible(), width > 800)
    if (width === 1280) {
      const watch = p
        .locator('#new-products .picture')
        .filter({ has: p.locator('a[href$="id=94"]') })
      await watch.scrollIntoViewIfNeeded()
      await watch.locator('.alternate[data-ready]').waitFor({ state: 'attached' })
      const opacity = () =>
        watch
          .locator('img')
          .evaluateAll((images) => images.map((image) => getComputedStyle(image).opacity))
      await p.mouse.move(0, 0)
      assert.deepEqual(await opacity(), ['1', '0'])
      await watch.hover()
      assert.deepEqual(await opacity(), ['0', '1'])
      await p.mouse.move(0, 0)
      assert.deepEqual(await opacity(), ['1', '0'])
    }
    const counter = p.locator('#trend-controls small')
    const names = () => p.locator('#trend-products article:not([inert]) .name').allTextContents()
    const initial = await names()
    assert.equal(initial.length, width < 760 ? 2 : 4)
    await p.locator('#trend-controls button').first().click()
    assert.equal((await names())[1], initial[0])
    assert.equal(await counter.textContent(), '08 / 08')
    await p.locator('#trend-controls button').last().click()
    assert.deepEqual(await names(), initial)
    if (width === 390) {
      await p.locator('#trend-controls button').last().tap()
      await p.evaluate(() => {
        document.querySelector('#trending').scrollIntoView()
      })
      await p.emulateMedia({ reducedMotion: 'no-preference' })
      await p.waitForFunction(
        () => document.querySelector('#trend-controls small').textContent === '03 / 08',
      )
      assert.equal(await counter.textContent(), '03 / 08')
    }
    await p.locator('#new-products .heart').first().click()
    await p.evaluate(() => scrollTo(0, 0))
    await p.waitForSelector('html:not([data-nav])')
    await p.locator('.navwish').click()
    await p.locator('dialog.wishlist .wish-add').click()
    await p.locator('dialog.bag .shopping-line').waitFor()
    await p.keyboard.press('Escape')
    await p.locator('.navwish').click()
    await p.locator('.wishlist .shopping-cost button').click()
    await p.locator('.wishlist .shopping-empty').waitFor()
    assert.deepEqual(errors, [])
    console.log(width, 'passed')
    await p.close()
  }
} finally {
  await browser.close()
}
