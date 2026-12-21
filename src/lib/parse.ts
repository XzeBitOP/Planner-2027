import { addDays, clockToMinutes, fromKey, minutesToClock, toKey } from './dates'
import { uid } from './ids'
import type { ParsedChip } from '../types'

const DAY_MAP: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
}

function parseTimeToken(text: string): { minutes: number; match: string } | null {
  const match = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i) || text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/)
  if (!match) return null
  if (match[3]) {
    let hour = Number(match[1])
    const minute = Number(match[2] ?? 0)
    const mer = match[3].toLowerCase()
    if (mer === 'pm' && hour < 12) hour += 12
    if (mer === 'am' && hour === 12) hour = 0
    return { minutes: hour * 60 + minute, match: match[0] }
  }
  return { minutes: Number(match[1]) * 60 + Number(match[2]), match: match[0] }
}

function strip(text: string, token: string): string {
  return text.replace(token, ' ').replace(/\s+/g, ' ').trim()
}

export function parsePlanLine(line: string): { title: string; time: string | null } {
  const time = parseTimeToken(line)
  const title = time ? strip(line, time.match) : line.trim()
  return { title: title || line.trim(), time: time ? minutesToClock(time.minutes) : null }
}

export function parseBrainDump(text: string, today: Date): ParsedChip[] {
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((raw) => parseBrainLine(raw, today))
}

function parseBrainLine(raw: string, today: Date): ParsedChip {
  let rest = raw
  const time = parseTimeToken(rest)
  if (time) rest = strip(rest, time.match)

  const every = rest.match(/\bevery\b/i)
  const days: number[] = []
  if (every) {
    rest = strip(rest, every[0])
    const tokens = rest.split(/\s+/)
    const kept: string[] = []
    for (const token of tokens) {
      const key = token.toLowerCase().replace(/[^a-z]/g, '')
      if (DAY_MAP[key] !== undefined) days.push(DAY_MAP[key])
      else kept.push(token)
    }
    rest = kept.join(' ')
  }

  let date = toKey(today)
  if (/\b(tmr|tomorrow)\b/i.test(rest)) {
    date = toKey(addDays(today, 1))
    rest = rest.replace(/\b(tmr|tomorrow)\b/gi, ' ')
  } else if (/\btoday\b/i.test(rest)) {
    rest = rest.replace(/\btoday\b/gi, ' ')
  } else {
    const dayHit = rest.match(
      /\b(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?)\b/i,
    )
    if (dayHit && days.length === 0) {
      const target = DAY_MAP[dayHit[1].toLowerCase()]
      if (target !== undefined) {
        const delta = (target - today.getDay() + 7) % 7
        date = toKey(addDays(today, delta === 0 ? 7 : delta))
        rest = strip(rest, dayHit[0])
      }
    }
  }

  const title = rest.replace(/\s+/g, ' ').trim() || raw
  if (days.length > 0) {
    const startMin = time?.minutes ?? 9 * 60
    return {
      id: uid(),
      raw,
      title,
      kind: 'recurring',
      days,
      startMin,
      endMin: startMin + 60,
      time: minutesToClock(startMin),
    }
  }
  if (time) {
    return {
      id: uid(),
      raw,
      title,
      kind: 'plan',
      date,
      time: minutesToClock(time.minutes),
      startMin: time.minutes,
      endMin: time.minutes + 60,
    }
  }
  if (date !== toKey(today)) {
    return { id: uid(), raw, title, kind: 'plan', date, time: null }
  }
  return { id: uid(), raw, title, kind: 'todo' }
}

export function weekdayName(day: number): string {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day] ?? ''
}

export function formatChip(chip: ParsedChip): string {
  if (chip.kind === 'recurring') {
    const days = (chip.days ?? []).map(weekdayName).join(' ')
    return `${chip.title} · every ${days}${chip.time ? ` ${chip.time}` : ''}`
  }
  if (chip.kind === 'plan') {
    const when = chip.date ? fromKey(chip.date) : null
    const day = when ? `${when.getDate()} ${when.toLocaleString('en', { month: 'short' })}` : ''
    return `${chip.title}${chip.time ? ` · ${chip.time}` : ''}${day ? ` · ${day}` : ''}`
  }
  return chip.title
}

export { clockToMinutes }
