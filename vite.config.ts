import { paymentApi } from './server/payhere.mjs'
import { defineConfig, loadEnv } from 'vite'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const project = fileURLToPath(new URL('.', import.meta.url))
const pages = resolve(project, 'html')

export default defineConfig(({ mode }) => ({
  root: pages,
  publicDir: resolve(project, 'public'),
  envDir: project,
  base: './',
  appType: 'mpa',
  plugins: [
    {
      name: 'store-opening',
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          const opening = readFileSync(resolve(pages, 'partials/opening.html'), 'utf8')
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
    alias: {
      '/src': resolve(project, 'src'),
      ...(mode === 'cdn' ? { lenis: resolve(project, 'src/lenis-cdn.ts') } : {}),
    },
  },
  build: {
    outDir: resolve(project, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: readdirSync(pages)
        .filter((name) => name.endsWith('.html'))
        .map((name) => resolve(pages, name)),
      output: {
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.endsWith('/three/build/three.module.js')) return 'three-renderer'
        },
      },
    },
  },
}))
