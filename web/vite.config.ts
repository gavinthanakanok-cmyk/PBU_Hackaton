import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv, type Plugin } from 'vite'

// Content JSON lives outside web/ (content/<animal>/<system>.json, owned by biology-content).
const contentDir = fileURLToPath(new URL('../content', import.meta.url))
const webDir = fileURLToPath(new URL('.', import.meta.url))

/**
 * Build only: <link rel="preload"> for the default lesson's model so the
 * download starts with the HTML instead of after the JS runs (QA I-6).
 * Keep in sync with LESSONS[0].modelUrl in src/registry.ts.
 */
function preloadModel(mode: string): Plugin {
  const ext = loadEnv(mode, webDir, 'VITE_').VITE_MODEL_EXT || 'glb'
  let base = '/'
  return {
    name: 'preload-model',
    apply: 'build',
    configResolved(c) {
      base = c.base
    },
    transformIndexHtml() {
      return [{ tag: 'link', attrs: { rel: 'preload', href: `${base}models/tilapia.${ext}`, as: 'fetch', crossorigin: 'anonymous' }, injectTo: 'head' }]
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), preloadModel(mode)],
  resolve: {
    alias: {
      '@content': contentDir,
    },
  },
  server: {
    fs: {
      allow: [webDir, contentDir],
    },
  },
  preview: {
    // Public demo through a Cloudflare quick tunnel (user request 2026-11-11).
    allowedHosts: ['.trycloudflare.com'],
  },
  build: {
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      output: {
        // three.js is shared by the main bundle and the lazy simulation chunks; give it its own,
        // clearly named chunk instead of one named after whichever module pulled it in (QA S-8).
        codeSplitting: {
          groups: [{ name: 'three-vendor', test: /[\\/]node_modules[\\/]three[\\/]/ }],
        },
      },
    },
  },
}))
