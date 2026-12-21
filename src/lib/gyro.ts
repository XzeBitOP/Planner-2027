export function startGyro(enabled: boolean): () => void {
  const root = document.documentElement
  const clear = () => {
    root.style.setProperty('--shine-x', '0px')
    root.style.setProperty('--shine-y', '0px')
    root.style.setProperty('--tilt-x', '0px')
    root.style.setProperty('--tilt-y', '0px')
  }
  clear()
  if (!enabled || !('DeviceOrientationEvent' in window)) return clear
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return clear

  let raf = 0
  let seen = false
  const onOrient = (event: DeviceOrientationEvent) => {
    if (event.gamma == null && event.beta == null) return
    seen = true
    const x = Math.max(-18, Math.min(18, (event.gamma ?? 0) * 0.7))
    const y = Math.max(-14, Math.min(14, ((event.beta ?? 45) - 45) * 0.45))
    if (raf) return
    raf = requestAnimationFrame(() => {
      root.style.setProperty('--shine-x', `${x.toFixed(2)}px`)
      root.style.setProperty('--shine-y', `${y.toFixed(2)}px`)
      raf = 0
    })
  }
  window.addEventListener('deviceorientation', onOrient)
  const timer = window.setTimeout(() => {
    if (!seen) window.removeEventListener('deviceorientation', onOrient)
  }, 1500)
  return () => {
    window.clearTimeout(timer)
    window.removeEventListener('deviceorientation', onOrient)
    if (raf) cancelAnimationFrame(raf)
    clear()
  }
}
