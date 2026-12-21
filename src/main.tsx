import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/instrument-serif/latin-400.css'
import './index.css'
import { ProfileGate } from './ProfileGate'
import { applyGlassPrefs, startGlassMonitor } from './lib/glass'

applyGlassPrefs()
startGlassMonitor()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProfileGate />
  </StrictMode>,
)

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  })
}
