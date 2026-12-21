function toRad(deg: number): number {
  return (deg * Math.PI) / 180
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI
}

export function sunsetLabel(date: Date, lat: number, lon: number): string {
  const start = new Date(date.getFullYear(), 0, 0)
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86400000)
  const lngHour = lon / 15
  const t = dayOfYear + (18 - lngHour) / 24
  const M = 0.9856 * t - 3.289
  let L = M + 1.916 * Math.sin(toRad(M)) + 0.02 * Math.sin(toRad(2 * M)) + 282.634
  L = (L + 360) % 360
  let RA = toDeg(Math.atan(0.91764 * Math.tan(toRad(L))))
  RA = (RA + 360) % 360
  const Lquad = Math.floor(L / 90) * 90
  const RAquad = Math.floor(RA / 90) * 90
  RA = (RA + (Lquad - RAquad)) / 15
  const sinDec = 0.39782 * Math.sin(toRad(L))
  const cosDec = Math.cos(Math.asin(sinDec))
  const cosH =
    (Math.cos(toRad(90.833)) - sinDec * Math.sin(toRad(lat))) / (cosDec * Math.cos(toRad(lat)))
  if (cosH > 1) return 'Sunset: polar night'
  if (cosH < -1) return 'Sunset: midnight sun'
  const H = toDeg(Math.acos(cosH)) / 15
  const T = H + RA - 0.06571 * t - 6.622
  let UT = (T - lngHour + 24) % 24
  const local = UT + -date.getTimezoneOffset() / 60
  const hours = ((local % 24) + 24) % 24
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  const adjH = m === 60 ? (h + 1) % 24 : h
  const adjM = m === 60 ? 0 : m
  const suffix = adjH >= 12 ? 'pm' : 'am'
  const hour12 = adjH % 12 === 0 ? 12 : adjH % 12
  return `Sunset ${hour12}:${String(adjM).padStart(2, '0')} ${suffix}`
}
