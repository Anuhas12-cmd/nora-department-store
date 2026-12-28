export default function config(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).json({ error: 'Use GET.' })
  return res.status(200).json({ enabled: false })
}
