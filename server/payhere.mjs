import { createHash, randomUUID, timingSafeEqual } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { check, InputError, priceBag } from '../src/pricing.mjs'
export { priceBag }
import { fetchProducts } from '../src/catalog.ts'

const md5 = (value) => createHash('md5').update(value).digest('hex').toUpperCase()
const statusCodes = { 2: 'paid', 0: 'pending', '-1': 'cancelled', '-2': 'failed', '-3': 'reversed' }
const endpoint = 'https://sandbox.payhere.lk/pay/checkout'
export function paymentApi(
  env = process.env,
  file = join(homedir(), '.nora-sandbox.sqlite'),
  load = fetchProducts,
) {
  const {
    PAYHERE_MERCHANT_ID: merchant,
    PAYHERE_MERCHANT_SECRET: secret,
    PAYHERE_PUBLIC_URL: base,
  } = env
  const enabled = !!(merchant && secret && /^https:\/\/[a-z0-9.-]+\/?$/i.test(base || ''))
  let db
  function orders() {
    if (!db) {
      db = new DatabaseSync(file)
      db.exec(
        'CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY,amount TEXT,lines TEXT,status TEXT,payment TEXT)',
      )
    }
    return db
  }
  return async function handle(req, res, next) {
    const url = new URL(req.url, 'http://localhost')
    if (!url.pathname.startsWith('/api/payhere/')) return next()
    const route = url.pathname.slice('/api/payhere/'.length)
    function send(code, data) {
      res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(data))
    }
    try {
      if (req.method === 'GET' && route === 'config') return send(200, { enabled })
      if (req.method === 'GET' && route === 'status') {
        const order = orders()
          .prepare('SELECT status,amount FROM orders WHERE id=?')
          .get(url.searchParams.get('order'))
        return order ? send(200, order) : send(404, { error: 'Order unavailable.' })
      }
      check(req.method === 'POST')
      let raw = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        raw += chunk
        check(raw.length < 24000)
      }
      if (route === 'notify') {
        check(
          enabled && req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'),
        )
        const data = new URLSearchParams(raw)
        const id = data.get('order_id'),
          payment = data.get('payment_id'),
          code = data.get('status_code')
        const amount = data.get('payhere_amount'),
          sig = data.get('md5sig')
        check(
          data.get('merchant_id') === merchant &&
            data.get('payhere_currency') === 'USD' &&
            Object.hasOwn(statusCodes, code),
        )
        const expected = md5(merchant + id + amount + 'USD' + code + md5(secret))
        check(
          /^[A-F0-9]{32}$/.test(sig) && timingSafeEqual(Buffer.from(sig), Buffer.from(expected)),
        )
        const order = orders().prepare('SELECT * FROM orders WHERE id=?').get(id)
        check(order && order.amount === amount && payment)
        // Repeated notifications must not undo a confirmed or reversed payment.
        if (
          order.status !== 'reversed' &&
          (order.status !== 'paid' || (code === '-3' && payment === order.payment))
        ) {
          if (code !== '0' || order.status === 'pending') {
            orders()
              .prepare('UPDATE orders SET status=?,payment=? WHERE id=?')
              .run(statusCodes[code], payment, id)
          }
        }
        return send(200, { received: true })
      }
      check(route === 'create' && req.headers['content-type']?.startsWith('application/json'))
      const { lines, total, customer } = JSON.parse(raw)
      const cents = await priceBag(lines, load)
      check(cents === total, 'Prices have changed. Review your bag before continuing.')
      const amount = (cents / 100).toFixed(2)
      if (!enabled) return send(200, { preview: true, amount })
      const details = {}
      for (const key of [
        'first_name',
        'last_name',
        'phone',
        'email',
        'address',
        'city',
        'country',
      ]) {
        const value = customer?.[key]
        check(
          typeof value === 'string' && value.trim() && value.length <= 200,
          'Check your contact and delivery details.',
        )
        details[key] = value.trim()
      }
      check(
        /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(details.email) &&
          /^\+?\d{7,15}$/.test(details.phone.replace(/[ ()-]/g, '')),
        'Check your email and phone number.',
      )
      const order_id = randomUUID()
      const origin = new URL(base).origin
      const fields = {
        ...details,
        order_id,
        merchant_id: merchant,
        amount,
        currency: 'USD',
        items: 'NORA ' + order_id,
        return_url: origin + '/checkout.html?order=' + order_id,
        cancel_url: origin + '/checkout.html?cancelled=1',
        notify_url: origin + '/api/payhere/notify',
        hash: md5(merchant + order_id + amount + 'USD' + md5(secret)),
      }
      orders()
        .prepare("INSERT INTO orders VALUES(?,?,?,'pending',NULL)")
        .run(order_id, amount, JSON.stringify(lines.map(({ id, qty }) => ({ id, qty }))))
      return send(200, { endpoint, fields })
    } catch (error) {
      if (error instanceof InputError || error instanceof SyntaxError)
        return send(400, {
          error: error instanceof InputError ? error.message : 'Invalid request.',
        })
      send(503, { error: 'Could not verify this order. Please try again.' })
    }
  }
}
