const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export function toKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function startOfWeek(date: Date): Date {
  const next = new Date(date)
  const day = next.getDay()
  const diff = day === 0 ? -6 : 1 - day
  next.setDate(next.getDate() + diff)
  next.setHours(0, 0, 0, 0)
  return next
}

export function weekNumber(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 1)
  const diff = (date.getTime() - start.getTime()) / 86400000
  return Math.ceil((diff + start.getDay() + 1) / 7)
}

export function monthLabel(date: Date): string {
  return MONTHS[date.getMonth()] ?? ''
}

export function weekdayShort(date: Date): string {
  return WEEKDAYS[date.getDay()] ?? ''
}

export function weekdayLong(date: Date): string {
  return WEEKDAYS_LONG[date.getDay()] ?? ''
}

export function greetingFor(date: Date): string {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function lastNDays(date: Date, n: number): string[] {
  return Array.from({ length: n }, (_, i) => toKey(addDays(date, i - (n - 1))))
}

export function daysUntil2027(now: Date): { label: string; value: number } {
  const start = new Date(2027, 0, 1)
  const end = new Date(2028, 0, 1)
  if (now < start) {
    const days = Math.ceil((start.getTime() - now.getTime()) / 86400000)
    return { label: `${days} day${days === 1 ? '' : 's'} to 2027`, value: days }
  }
  if (now < end) {
    const days = Math.ceil((end.getTime() - now.getTime()) / 86400000)
    return { label: `${days} day${days === 1 ? '' : 's'} left in 2027`, value: days }
  }
  return { label: '2027 is complete', value: 0 }
}

export function minutesToLabel(min: number): string {
  const wrapped = ((min % 1440) + 1440) % 1440
  const h = Math.floor(wrapped / 60)
  const m = wrapped % 60
  const suffix = h >= 12 ? 'pm' : 'am'
  const hour = h % 12 === 0 ? 12 : h % 12
  return m === 0 ? `${hour}${suffix}` : `${hour}:${pad(m)}${suffix}`
}

export function minutesToClock(min: number): string {
  const wrapped = ((min % 1440) + 1440) % 1440
  return `${pad(Math.floor(wrapped / 60))}:${pad(wrapped % 60)}`
}

export function clockToMinutes(value: string): number {
  const [h, m] = value.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

export function isWeekend(key: string): boolean {
  const day = fromKey(key).getDay()
  return day === 0 || day === 6
}

export function monthMatrix(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1)
  const startPad = (first.getDay() + 6) % 7
  const days = new Date(year, month + 1, 0).getDate()
  const cells: (Date | null)[] = Array.from({ length: startPad }, () => null)
  for (let d = 1; d <= days; d += 1) cells.push(new Date(year, month, d))
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}
