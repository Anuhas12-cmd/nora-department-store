import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { priceBag, paymentApi } from '../server/payhere.mjs'

test('Reprice catalogue lines and reject duplicate, excess and invalid quantities', async () => {
  const load = async () => [
    { id: 1, stock: 3, price: 9.99 },
    { id: 174, stock: 1, price: 599.99 },
  ]
  await assert.rejects(priceBag([{ id: 10013, qty: 1 }], load))
  assert.equal(
    await priceBag(
      [
        { id: 1, qty: 2 },
        { id: 174, qty: 1 },
      ],
      load,
    ),
    61997,
  )
  for (const qty of [0, -1, 0.4, 4]) await assert.rejects(priceBag([{ id: 1, qty }], load))
  await assert.rejects(
    priceBag(
      [
        { id: 1, qty: 1 },
        { id: 1, qty: 2 },
      ],
      load,
    ),
  )
})
test('Sandbox validates total, merchant, signature, amount and payment status', async (t) => {
  const api = paymentApi(
    {
      PAYHERE_MERCHANT_ID: '12345',
      PAYHERE_MERCHANT_SECRET: 'fixture',
      PAYHERE_PUBLIC_URL: 'https://example.com',
    },
    ':memory:',
    async () => [{ id: 174, stock: 2, price: 599.99 }],
  )
  const server = createServer((req, res) => api(req, res, () => res.end()))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port + '/api/payhere/'
  const create = (total) =>
    fetch(base + 'create', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        lines: [{ id: 174, qty: 1 }],
        total,
        customer: {
          first_name: 'Test',
          last_name: 'Shopper',
          phone: '0771234567',
          email: 'user@example.com',
          address: '1 Sample Road',
          city: 'Kandy',
          country: 'Sri Lanka',
        },
      }),
    })
  assert.equal((await create(100)).status, 400)
  const { endpoint, fields } = await (await create(59999)).json()
  assert.equal(endpoint, 'https://sandbox.payhere.lk/pay/checkout')
  const md5 = (value) => createHash('md5').update(value).digest('hex').toUpperCase()
  const id = fields.order_id
  assert.equal(fields.hash, md5('12345' + id + '599.99USD' + md5('fixture')))
  const status = async () => (await (await fetch(base + 'status?order=' + id)).json()).status
  const notify = (code, amount = '599.99', merchant = '12345', sig) =>
    fetch(base + 'notify', {
      method: 'POST',
      body: new URLSearchParams({
        merchant_id: merchant,
        order_id: id,
        payment_id: '654321',
        payhere_amount: amount,
        payhere_currency: 'USD',
        status_code: code,
        md5sig: sig || md5(merchant + id + amount + 'USD' + code + md5('fixture')),
      }),
    })
  assert.equal((await notify('2', '1.00')).status, 400)
  assert.equal((await notify('2', '599.99', '111')).status, 400)
  assert.equal((await notify('2', '599.99', '12345', '0'.repeat(32))).status, 400)
  assert.equal(await status(), 'pending')
  for (const code of ['2', '2', '0', '-1', '-2']) {
    assert.equal((await notify(code)).status, 200)
    assert.equal(await status(), 'paid')
  }
  await notify('-3')
  await notify('2')
  assert.equal(await status(), 'reversed')
})
