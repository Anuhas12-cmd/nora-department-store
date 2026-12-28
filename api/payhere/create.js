import { priceBag, InputError } from '../../src/pricing.mjs'

// The public demo verifies the basket without collecting delivery details or taking payments.
export default async function create(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' })
  if (!req.headers['content-type']?.startsWith('application/json'))
    return res.status(415).json({ error: 'Expected JSON.' })
  try {
    const { lines, total } = req.body ?? {}
    const cents = await priceBag(lines)
    if (cents !== total)
      return res
        .status(400)
        .json({ error: 'Prices have changed. Review your bag before continuing.' })
    return res.status(200).json({ preview: true, amount: (cents / 100).toFixed(2) })
  } catch (error) {
    if (error instanceof InputError) return res.status(400).json({ error: error.message })
    return res.status(503).json({ error: 'Could not verify this order. Please try again.' })
  }
}
