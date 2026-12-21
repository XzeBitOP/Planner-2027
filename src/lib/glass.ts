export type WallpaperId = 'aurora' | 'ember' | 'tide' | 'meadow' | 'paper'
export type GlassMode = 'auto' | 'full' | 'reduced'

export const WALLPAPERS: { id: WallpaperId; label: string }[] = [
  { id: 'aurora', label: 'Aurora' },
  { id: 'ember', label: 'Ember' },
  { id: 'tide', label: 'Tide' },
  { id: 'meadow', label: 'Meadow' },
  { id: 'paper', label: 'Paper' },
]

const WALLPAPER_KEY = 'planner-2027-wallpaper'
const GLASS_KEY = 'planner-2027-glass'

export function readWallpaper(): WallpaperId {
  const value = localStorage.getItem(WALLPAPER_KEY)
  return WALLPAPERS.some((item) => item.id === value) ? (value as WallpaperId) : 'aurora'
}

export function readGlassMode(): GlassMode {
  const value = localStorage.getItem(GLASS_KEY)
  return value === 'full' || value === 'reduced' || value === 'auto' ? value : 'auto'
}

export function writeWallpaper(id: WallpaperId) {
  localStorage.setItem(WALLPAPER_KEY, id)
  applyGlassPrefs()
}

export function writeGlassMode(mode: GlassMode) {
  localStorage.setItem(GLASS_KEY, mode)
  applyGlassPrefs()
}

function lowEndDevice() {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  const cores = navigator.hardwareConcurrency || 8
  const coarse = window.matchMedia('(pointer: coarse)').matches
  return (typeof memory === 'number' && memory <= 4) || (coarse && cores <= 4)
}

export function applyGlassPrefs() {
  const root = document.documentElement
  const mode = readGlassMode()
  root.dataset.wallpaper = readWallpaper()
  root.dataset.glassPref = mode
  const reduced = mode === 'reduced' || (mode === 'auto' && (lowEndDevice() || root.dataset.glassAuto === 'reduced'))
  root.dataset.glass = reduced ? 'reduced' : 'full'
}

export function startGlassMonitor() {
  applyGlassPrefs()
  if (readGlassMode() !== 'auto' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => undefined

  let frames = 0
  let last = performance.now()
  let raf = 0
  const started = last

  const tick = (now: number) => {
    frames += 1
    if (now - started >= 1800) {
      const fps = (frames * 1000) / (now - started)
      if (fps < 42 && readGlassMode() === 'auto') {
        document.documentElement.dataset.glassAuto = 'reduced'
        applyGlassPrefs()
      }
      return
    }
    last = now
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(raf)
}
