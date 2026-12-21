import { useSyncExternalStore } from 'react'
import type { Appointment, Doctor, Message, Patient, Slot, State, Status, VisitType } from './types'
import { DOCTORS } from '../data/doctors'
import { addDays, nowTime, today, weekday } from './dates'
import { FUTURE_DAYS, PAST_DAYS, makeId, seedDay } from './seed'

const KEY = 'aura-demo-v1'
export const BOOKING_WINDOW = 60

const fresh = (): State => {
  const from = addDays(today(), -PAST_DAYS)
  const to = addDays(today(), FUTURE_DAYS)
  const appointments: Appointment[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) appointments.push(...seedDay(DOCTORS, d))
  return { doctors: DOCTORS, appointments, messages: [], subscribers: [], seededFrom: from, seededTo: to }
}

/** Keeps sample data believable when the demo is reopened days later. */
const rollForward = (s: State): State => {
  const t = today()
  const now = nowTime()
  const to = addDays(t, FUTURE_DAYS)
  let changed = false
  const appointments = s.appointments.map((a) => {
    if (a.source === 'sample' && (a.status === 'confirmed' || a.status === 'pending') && (a.date < t || (a.date === t && a.time < now))) {
      changed = true
      return { ...a, status: 'completed' as const, payment: 'paid' as const }
    }
    return a
  })
  if (s.seededTo < to) {
    changed = true
    const taken = new Set(appointments.map((a) => slotKey(a.doctorId, a.date, a.time)))
    for (let d = addDays(s.seededTo, 1); d <= to; d = addDays(d, 1))
      appointments.push(...seedDay(s.doctors.filter((x) => x.active), d).filter((a) => !taken.has(slotKey(a.doctorId, a.date, a.time))))
  }
  return changed ? { ...s, appointments, seededTo: s.seededTo < to ? to : s.seededTo } : s
}

const slotKey = (doctorId: string, date: string, time: string) => `${doctorId}|${date}|${time}`

const read = (): State | null => {
  try {
    const raw = localStorage.getItem(KEY)
    const s = raw ? (JSON.parse(raw) as State) : null
    return s && Array.isArray(s.doctors) && Array.isArray(s.appointments) && Array.isArray(s.messages) && Array.isArray(s.subscribers) && s.seededTo ? s : null
  } catch {
    return null
  }
}
const persist = (s: State) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}

let state: State = rollForward(read() ?? fresh())
persist(state)
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
/** Returns false when the browser refused to save (private mode, storage full). The change still applies to this tab. */
const set = (next: State) => {
  state = next
  const saved = persist(next)
  emit()
  return saved
}
/** Re-read before writing, so two open tabs never overwrite each other. */
const sync = () => { state = read() ?? state }

window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return
  sync()
  emit()
})

export const useStore = () => useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb) }, () => state)
export const getState = () => state

const indexes = new WeakMap<Appointment[], Map<string, Appointment>>()
const activeIndex = (list: Appointment[]) => {
  let m = indexes.get(list)
  if (!m) {
    m = new Map()
    for (const a of list) if (a.status !== 'cancelled') m.set(slotKey(a.doctorId, a.date, a.time), a)
    indexes.set(list, m)
  }
  return m
}

export const slotsFor = (s: State, doc: Doctor, date: string): Slot[] => {
  if (!doc.active || !doc.days.includes(weekday(date))) return []
  const idx = activeIndex(s.appointments)
  const past = date < today()
  const now = nowTime()
  return doc.slots.map((time) => ({
    time,
    state: idx.has(slotKey(doc.id, date, time)) ? 'booked' : past || (date === today() && time <= now) ? 'past' : 'open',
  }))
}
export const openCount = (s: State, doc: Doctor, date: string) => slotsFor(s, doc, date).filter((x) => x.state === 'open').length
export const nextOpen = (s: State, doc: Doctor): { date: string; time: string } | null => {
  for (let i = 0; i <= BOOKING_WINDOW; i++) {
    const date = addDays(today(), i)
    const slot = slotsFor(s, doc, date).find((x) => x.state === 'open')
    if (slot) return { date, time: slot.time }
  }
  return null
}
export const feeFor = (doc: Doctor, type: VisitType) => (type === 'followup' ? Math.round(doc.fee * 0.6) : doc.fee)

type Result<T> = { ok: true; value: T; saved: boolean } | { ok: false; error: string }

export const book = (input: { doctorId: string; type: VisitType; date: string; time: string; patient: Patient }): Result<Appointment> => {
  sync()
  const doc = state.doctors.find((d) => d.id === input.doctorId)
  if (!doc?.active) return { ok: false, error: 'This doctor is no longer taking bookings. Please choose another.' }
  const slot = slotsFor(state, doc, input.date).find((x) => x.time === input.time)
  if (slot?.state !== 'open') {
    emit()
    return { ok: false, error: slot?.state === 'booked' ? 'That slot was just booked by someone else. Please pick another time.' : 'That time is no longer available. Please pick another.' }
  }
  let id = makeId()
  while (state.appointments.some((a) => a.id === id)) id = makeId()
  const value: Appointment = { ...input, id, status: 'pending', payment: 'due', fee: feeFor(doc, input.type), createdAt: new Date().toISOString(), source: 'website' }
  return { ok: true, value, saved: set({ ...state, appointments: [...state.appointments, value] }) }
}

export const setStatus = (id: string, status: Status): Result<Appointment> => {
  sync()
  const a = state.appointments.find((x) => x.id === id)
  if (!a) return { ok: false, error: 'This appointment no longer exists.' }
  if (a.status === 'cancelled' && status !== 'cancelled' && activeIndex(state.appointments).has(slotKey(a.doctorId, a.date, a.time))) {
    emit()
    return { ok: false, error: 'Another patient now holds this slot, so it can’t be reopened.' }
  }
  const payment = status === 'completed' ? 'paid' : status === 'cancelled' ? (a.payment === 'paid' ? 'refunded' : 'void') : 'due'
  const value: Appointment = { ...a, status, payment }
  return { ok: true, value, saved: set({ ...state, appointments: state.appointments.map((x) => (x.id === id ? value : x)) }) }
}

export const findAppointment = (id: string, phone: string) => {
  const clean = id.trim().toUpperCase().replace(/^AUR-?/, '')
  return state.appointments.find((a) => a.id === `AUR-${clean}` && a.patient.phone === phone)
}
export const saveDoctor = (doc: Doctor) => {
  sync()
  const exists = state.doctors.some((d) => d.id === doc.id)
  return set({ ...state, doctors: exists ? state.doctors.map((d) => (d.id === doc.id ? doc : d)) : [...state.doctors, doc] })
}
export const addMessage = (m: Omit<Message, 'id' | 'at'>) => {
  sync()
  return set({ ...state, messages: [{ ...m, id: makeId(), at: new Date().toISOString() }, ...state.messages] })
}
export const subscribe = (email: string): 'added' | 'exists' => {
  sync()
  const e = email.trim().toLowerCase()
  if (state.subscribers.includes(e)) return 'exists'
  set({ ...state, subscribers: [...state.subscribers, e] })
  return 'added'
}
export const resetDemo = () => set(fresh())

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
export const cleanPhone = (v: string) => { const d = v.replace(/\D/g, ''); return d.length === 12 && d.startsWith('91') ? d.slice(2) : d.length === 11 && d.startsWith('0') ? d.slice(1) : d }
export const isPhone = (v: string) => /^[6-9]\d{9}$/.test(cleanPhone(v))
