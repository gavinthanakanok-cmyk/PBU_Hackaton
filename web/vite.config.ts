import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Content JSON lives outside web/ (content/<animal>/<system>.json, owned by biology-content).
const contentDir = fileURLToPath(new URL('../content', import.meta.url))
const webDir = fileURLToPath(new URL('.', import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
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
  build: {
    chunkSizeWarningLimit: 1500,
  },
})
