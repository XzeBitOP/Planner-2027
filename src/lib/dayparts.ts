import type { PlanItem, Settings } from '../types'

export type DaypartId = 'morning' | 'afternoon' | 'evening'

export const DAYPARTS: { id: DaypartId; label: string }[] = [
  { id: 'morning', label: 'Morning' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'evening', label: 'Evening' },
]

export function minutesNow(date: Date): number {
  return date.getHours() * 60 + date.getMinutes()
}

export function daypartFor(minutes: number, settings: Settings): DaypartId {
  const blocks = [
    { id: 'morning' as const, start: settings.morningStart },
    { id: 'afternoon' as const, start: settings.afternoonStart },
    { id: 'evening' as const, start: settings.eveningStart },
  ].sort((a, b) => a.start - b.start)
  let current = blocks[blocks.length - 1]?.id ?? 'evening'
  for (const block of blocks) {
    if (minutes >= block.start) current = block.id
  }
  return current
}

export function groupPlan(items: PlanItem[], settings: Settings): Record<DaypartId | 'anytime', PlanItem[]> {
  const groups: Record<DaypartId | 'anytime', PlanItem[]> = {
    morning: [],
    afternoon: [],
    evening: [],
    anytime: [],
  }
  for (const item of items) {
    if (!item.time) {
      groups.anytime.push(item)
      continue
    }
    const [h, m] = item.time.split(':').map(Number)
    groups[daypartFor((h ?? 0) * 60 + (m ?? 0), settings)].push(item)
  }
  return groups
}

export function energyMessage(value: number): string {
  if (value < 30) return 'Low energy. Keep the day gentle.'
  if (value < 60) return 'Steady enough for the next block.'
  if (value < 85) return 'Good energy. Stay with the plan.'
  return 'Bright and ready.'
}
