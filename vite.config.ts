import { paymentApi } from './payhere.mjs'
import { defineConfig, loadEnv } from 'vite'
import { readFileSync } from 'node:fs'
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export default defineConfig(({ mode }) => ({
  base: './',
  appType: 'mpa',
  plugins: [
    {
      name: 'store-opening',
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          const opening = readFileSync(new URL('./src/opening.html', import.meta.url), 'utf8')
          return html.replace('<!-- store-opening -->', opening)
        },
      },
    },
    {
      name: 'sandbox-checkout',
      configureServer(server) {
        server.middlewares.use(paymentApi(loadEnv(mode, process.cwd(), 'PAYHERE_')))
      },
      configurePreviewServer(server) {
        server.middlewares.use(paymentApi(loadEnv(mode, process.cwd(), 'PAYHERE_')))
      },
    },
  ],
  resolve: {
    alias:
      mode === 'cdn'
        ? { lenis: fileURLToPath(new URL('./src/lenis-cdn.ts', import.meta.url)) }
        : {},
  },
  build: {
    rollupOptions: {
      input: readdirSync('.').filter((name) => name.endsWith('.html')),
      output: {
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.endsWith('/three/build/three.module.js')) return 'three-renderer'
        },
      },
    },
  },
}))
