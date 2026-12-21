import type { Appointment, Doctor, Status } from './types'
import { addDays, nowTime, today, weekday } from './dates'

const FIRST = ['Aditi', 'Sanjay', 'Neha', 'Vikram', 'Isha', 'Rahul', 'Kavita', 'Omkar', 'Sneha', 'Manish', 'Pooja', 'Arjun', 'Shruti', 'Nikhil', 'Farah', 'Siddharth', 'Lata', 'Imran', 'Rutuja', 'Joseph', 'Gauri', 'Harsh', 'Tanvi', 'Deepak']
const LAST = ['Patil', 'Joshi', 'Shah', 'Kale', 'Fernandes', 'Iyer', 'Gokhale', 'Khan', 'Bhosale', 'Rao', 'Chavan', 'Mistry', 'Sethi', 'Pawar', 'Nair', 'Deshpande']
const REASONS: Record<string, string[]> = {
  Cardiologist: ['Blood pressure review', 'Annual heart check', 'Occasional palpitations', 'Cholesterol report review'],
  Dermatologist: ['Recurring acne', 'Pigmentation on cheeks', 'Hair fall since monsoon', 'Mole check'],
  'Orthopedic Specialist': ['Knee pain after running', 'Lower back stiffness', 'Shoulder injury follow-up', 'Neck pain from desk work'],
  'General Physician': ['Fever for two days', 'Annual health check', 'Thyroid medicine review', 'Persistent tiredness'],
}

/** Small seeded generator: the same doctor, day and slot always give the same sample. */
const rng = (key: string) => {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const makeId = (rand: () => number = Math.random) => 'AUR-' + Array.from({ length: 6 }, () => ALPHA[Math.floor(rand() * ALPHA.length)]).join('')

export const PAST_DAYS = 182
export const FUTURE_DAYS = 28

export const seedDay = (doctors: Doctor[], date: string): Appointment[] => {
  const t = today()
  const ahead = Math.round((Date.parse(date) - Date.parse(t)) / 864e5)
  const fill = ahead < 0 ? 0.38 - Math.min(0.2, (-ahead / PAST_DAYS) * 0.2) : Math.max(0.12, 0.56 - ahead * 0.035)
  return doctors.flatMap((doc) => {
    if (!doc.days.includes(weekday(date))) return []
    return doc.slots.flatMap((time): Appointment[] => {
      const r = rng(`${doc.id}${date}${time}`)
      if (r() > fill) return []
      const pi = Math.floor(r() * 260)
      const first = FIRST[pi % FIRST.length]
      const last = LAST[(pi * 7) % LAST.length]
      const kind = r()
      const type = kind < 0.6 ? 'clinic' : kind < 0.82 ? 'video' : 'followup'
      const over = date < t || (date === t && time < nowTime())
      const s = r()
      const status: Status = over ? (s < 0.9 ? 'completed' : 'cancelled') : s < 0.68 ? 'confirmed' : s < 0.95 ? 'pending' : 'cancelled'
      const reasons = REASONS[doc.specialty] ?? ['General consultation']
      return [{
        id: makeId(r), doctorId: doc.id, type, date, time, status,
        payment: status === 'completed' ? 'paid' : status === 'cancelled' ? 'void' : 'due',
        fee: type === 'followup' ? Math.round(doc.fee * 0.6) : doc.fee,
        createdAt: `${addDays(date, -1 - Math.floor(r() * 6))}T10:00:00`,
        patient: { name: `${first} ${last}`, phone: `90000${String(10000 + pi * 37).slice(0, 5)}`, email: `${first}.${last}@example.com`.toLowerCase(), age: 19 + ((pi * 13) % 58), reason: reasons[Math.floor(r() * reasons.length)] },
        source: 'sample',
      }]
    })
  })
}
