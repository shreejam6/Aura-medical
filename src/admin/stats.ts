import { MONTHS, addDays, parse, today, weekday } from '../lib/dates'
import type { Appointment, State, VisitType } from '../lib/types'

export const revenue = (list: Appointment[]) => list.reduce((n, a) => n + (a.payment === 'paid' ? a.fee : 0), 0)

/** The day a booking counts towards. A visit marked completed ahead of its date counts today. */
export const countedOn = (a: Appointment) => (a.status === 'completed' && a.date > today() ? today() : a.date)

export type Bucket = { label: string; full: string; revenue: number; visits: number } & Record<VisitType, number>
const bucket = (label: string, full: string, list: Appointment[]): Bucket => {
  const seen = list.filter((a) => a.status === 'completed')
  const count = (t: VisitType) => seen.filter((a) => a.type === t).length
  return { label, full, revenue: revenue(list), visits: seen.length, clinic: count('clinic'), video: count('video'), followup: count('followup') }
}

/** Last `n` weeks, Monday to Sunday, ending with the current week. */
export const byWeek = (s: State, n = 12, doctorId = ''): Bucket[] => {
  const t = today()
  const monday = addDays(t, -((weekday(t) + 6) % 7))
  const list = s.appointments.filter((a) => countedOn(a) <= t && (!doctorId || a.doctorId === doctorId))
  return Array.from({ length: n }, (_, i) => {
    const from = addDays(monday, (i - n + 1) * 7)
    const to = addDays(from, 6)
    const d = parse(from)
    const label = `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`
    return bucket(label, i === n - 1 ? `Week of ${label}, so far` : `Week of ${label}`, list.filter((a) => countedOn(a) >= from && countedOn(a) <= to))
  })
}

/** Last `n` calendar months, ending with the current month. */
export const byMonth = (s: State, n = 6, doctorId = ''): Bucket[] => {
  const t = parse(today())
  const list = s.appointments.filter((a) => countedOn(a) <= today() && (!doctorId || a.doctorId === doctorId))
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(t.getFullYear(), t.getMonth() - n + 1 + i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const name = MONTHS[d.getMonth()]
    return bucket(name.slice(0, 3), i === n - 1 ? `${name}, so far` : `${name} ${d.getFullYear()}`, list.filter((a) => countedOn(a).startsWith(key)))
  })
}

/** Paid revenue this month against the same number of days last month. */
export const monthDelta = (s: State) => {
  const t = today()
  const d = parse(t)
  const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1)
  const prevKey = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`
  const now = revenue(s.appointments.filter((a) => countedOn(a).startsWith(t.slice(0, 7)) && countedOn(a) <= t))
  const before = revenue(s.appointments.filter((a) => a.date.startsWith(prevKey) && a.date.slice(8) <= t.slice(8)))
  return { now, pct: before ? Math.round(((now - before) / before) * 100) : null, prevName: MONTHS[prev.getMonth()] }
}

export type PatientRow = { phone: string; name: string; email: string; age: number; visits: Appointment[]; last: string; spent: number }
export const patients = (s: State): PatientRow[] => {
  const m = new Map<string, Appointment[]>()
  for (const a of s.appointments) {
    const key = `${a.patient.phone}|${a.patient.name.toLowerCase()}`
    m.set(key, [...(m.get(key) ?? []), a])
  }
  return [...m.values()].map((v) => {
    const visits = v.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
    const p = visits.reduce((x, a) => (a.createdAt > x.createdAt ? a : x)).patient
    return { phone: p.phone, name: p.name, email: p.email, age: p.age, visits, last: visits[0].date, spent: revenue(visits) }
  }).sort((a, b) => a.name.localeCompare(b.name))
}
