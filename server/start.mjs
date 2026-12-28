import { createGzip } from 'node:zlib'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { paymentApi } from './payhere.mjs'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
if (existsSync('.env.local')) process.loadEnvFile('.env.local')
const api = paymentApi()
const types = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  png: 'image/png',
  woff2: 'font/woff2',
}
const port = Number(process.env.PORT || 4173)
createServer((request, response) =>
  api(request, response, async () => {
    try {
      const path = new URL(request.url, 'http://localhost').pathname
      const name = path === '/' ? 'index.html' : path.slice(1)
      const match = /^(?:assets\/)?[a-zA-Z0-9_-]+\.(html|js|css|webp|svg|png|woff2)$/.exec(name)
      if (!match) throw Error()
      const ext = match[1]
      const file = new URL('../dist/' + name, import.meta.url)
      const data = await readFile(file)
      const compress =
        data.length > 1024 &&
        ['html', 'js', 'css', 'svg'].includes(ext) &&
        /\bgzip\b/.test(request.headers['accept-encoding'] || '')
      response.writeHead(200, {
        'Content-Type': types[ext],
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': name.startsWith('assets/')
          ? 'public, max-age=31536000, immutable'
          : 'no-cache',
        Vary: 'Accept-Encoding',
        ...(compress ? { 'Content-Encoding': 'gzip' } : {}),
      })
      if (compress) await pipeline(Readable.from([data]), createGzip(), response)
      else response.end(data)
    } catch {
      if (response.headersSent) return
      response.writeHead(404)
      response.end('Page unavailable')
    }
  }),
).listen(port, '127.0.0.1', () => console.log('NORA & CO.   http://127.0.0.1:' + port + '/'))
