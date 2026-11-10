import '@fontsource/noto-sans-thai/400.css'
import '@fontsource/noto-sans-thai/600.css'
import '@fontsource/noto-sans-thai/700.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { findLesson } from './registry'
import { preloadModelGLTF } from './three/loader'
import './styles.css'

// Start downloading and parsing the model before React mounts (QA I-6). index.html
// also has a <link rel="preload"> for it, added at build time (vite.config.ts).
if (!import.meta.env.DEV) preloadModelGLTF(findLesson(decodeURIComponent(window.location.hash.replace(/^#\/?/, ''))).modelUrl)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
