import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/plus-jakarta-sans/latin-400.css'
import '@fontsource/plus-jakarta-sans/latin-500.css'
import '@fontsource/plus-jakarta-sans/latin-600.css'
import '@fontsource/plus-jakarta-sans/latin-700.css'
import '@fontsource/plus-jakarta-sans/latin-800.css'
import '@fontsource/instrument-serif/latin-400.css'
import './index.css'
import App from './App'
import { PinGate } from './PinGate'
import { PlannerProvider } from './store'
import { SyncProvider } from './SyncProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PlannerProvider>
      <PinGate>
        <SyncProvider>
          <App />
        </SyncProvider>
      </PinGate>
    </PlannerProvider>
  </StrictMode>,
)

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  })
}
