import { useSyncExternalStore } from 'react'
import type { Appointment, Doctor, Message, Patient, Slot, State, Status, VisitType } from './types'
import { DOCTORS } from '../data/doctors'
import { addDays, nowTime, today, weekday } from './dates'
import { RemoteError, SHARED, call, endSession, hasSession, passwordSignIn } from './remote'
import { FUTURE_DAYS, PAST_DAYS, makeId, seedDay } from './seed'

const KEY = 'aura-demo-v1'
export const BOOKING_WINDOW = 60

const fresh = (): State => {
  const from = addDays(today(), -PAST_DAYS)
  const to = addDays(today(), FUTURE_DAYS)
  const appointments: Appointment[] = []
  // With the shared database there is no sample data: the admin counts real bookings only.
  if (!SHARED) for (let d = from; d <= to; d = addDays(d, 1)) appointments.push(...seedDay(DOCTORS, d))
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

let state: State = SHARED ? { ...fresh(), busy: new Set() } : rollForward(read() ?? fresh())
if (!SHARED) persist(state)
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
  if (SHARED || e.key !== KEY) return
  sync()
  emit()
})

export const useStore = () => useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb) }, () => state)
export const getState = () => state

// ---------- Shared database ----------
// Bookings come only from the database and never touch local storage.

type PublicData = { doctors: Doctor[]; busy: string[]; changes: Record<string, Status> }
type AdminData = { appointments: Appointment[]; messages: Message[]; subscribers: string[] }
let base = state
let open: PublicData = { doctors: DOCTORS, busy: [], changes: {} }
let own: AdminData | null = null
/** Bookings this visitor made or looked up in this tab. */
let mine: Appointment[] = []
let shown = ''
let turn = 0

const compose = (offline = false) => {
  const sig = JSON.stringify([open, own, mine, offline, today()])
  if (sig === shown) return
  shown = sig
  if (base.seededTo !== addDays(today(), FUTURE_DAYS)) base = fresh()
  const real = own?.appointments ?? mine
  const taken = new Set(real.filter((a) => a.status !== 'cancelled').map((a) => slotKey(a.doctorId, a.date, a.time)))
  const samples = base.appointments
    .map((a): Appointment => { const c = open.changes[a.id]; return c && c !== a.status ? { ...a, status: c, payment: c === 'completed' ? 'paid' : c === 'cancelled' ? 'void' : 'due' } : a })
    .filter((a) => a.status === 'cancelled' || !taken.has(slotKey(a.doctorId, a.date, a.time)))
  state = rollForward({
    ...base, doctors: open.doctors.length ? open.doctors : DOCTORS, appointments: [...samples, ...real],
    messages: own?.messages ?? [], subscribers: own?.subscribers ?? [], busy: new Set(own ? [] : open.busy), admin: !!own, offline,
  })
  emit()
}
const refresh = async () => {
  const n = ++turn
  try {
    const wantOwn = await hasSession()
    const [pub, adm, seen] = await Promise.all([
      call<PublicData>('public_data'),
      wantOwn ? call<AdminData>('admin_data').catch((e) => { if (e instanceof RemoteError && e.code === 'not_admin') return null; throw e }) : null,
      wantOwn ? mine : Promise.all(mine.map(async (a) => (a.source === 'website' ? ((await call<Appointment | null>('track_booking', { p_id: a.id, p_phone: a.patient.phone })) ?? a) : a))),
    ])
    if (n !== turn) return
    open = pub
    own = adm
    mine = seen
    compose()
  } catch {
    if (n === turn) compose(true)
  }
}
const remember = (a: Appointment) => {
  turn++ // An older refresh must not overwrite this.
  mine = [...mine.filter((x) => x.id !== a.id), a]
  const key = slotKey(a.doctorId, a.date, a.time)
  open = { ...open, busy: a.status === 'cancelled' ? open.busy.filter((k) => k !== key) : [...new Set([...open.busy, key])] }
  compose()
}
const why = (e: unknown) => (e instanceof RemoteError ? e : new RemoteError('offline'))

/** Resolves once the first load is in, or after six seconds so a slow network never blocks the site. */
export const ready: Promise<unknown> = SHARED ? Promise.race([refresh(), new Promise((r) => setTimeout(r, 6000))]) : Promise.resolve()
if (SHARED) {
  const tick = () => { if (!document.hidden) void refresh() }
  // Every 10 seconds for the admin, every 30 for visitors.
  let beat = 0
  setInterval(() => { if (own || ++beat % 3 === 0) tick() }, 10_000)
  document.addEventListener('visibilitychange', tick)
}

export const signIn = async (email: string, password: string): Promise<string | null> => {
  try {
    await passwordSignIn(email, password)
    turn++
    own = await call<AdminData>('admin_data')
    compose()
    return null
  } catch (e) {
    await endSession()
    return e instanceof RemoteError && e.code === 'not_admin' ? 'This account isn’t set up as the clinic admin.' : (e as Error).message
  }
}
export const signOut = async () => {
  turn++
  own = null
  mine = []
  await endSession()
  compose()
  await refresh()
}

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
    state: idx.has(slotKey(doc.id, date, time)) || s.busy?.has(slotKey(doc.id, date, time)) ? 'booked' : past || (date === today() && time <= now) ? 'past' : 'open',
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

/** `retime` means the chosen slot is the problem, so the patient should pick another. */
type Result<T> = { ok: true; value: T; saved: boolean } | { ok: false; error: string; retime?: boolean }

export const book = async (input: { doctorId: string; type: VisitType; date: string; time: string; patient: Patient }): Promise<Result<Appointment>> => {
  if (SHARED) await refresh()
  else sync()
  const doc = state.doctors.find((d) => d.id === input.doctorId)
  if (!doc?.active) return { ok: false, error: 'This doctor is no longer taking bookings. Please choose another.' }
  const slot = slotsFor(state, doc, input.date).find((x) => x.time === input.time)
  if (slot?.state !== 'open') {
    emit()
    return { ok: false, retime: true, error: slot?.state === 'booked' ? 'That slot was just booked by someone else. Please pick another time.' : 'That time is no longer available. Please pick another.' }
  }
  if (SHARED) {
    const p = input.patient
    try {
      const value = await call<Appointment>('book_appointment', { p_doctor: doc.id, p_type: input.type, p_date: input.date, p_time: input.time, p_name: p.name, p_phone: p.phone, p_email: p.email, p_age: p.age, p_reason: p.reason })
      remember(value)
      void refresh()
      return { ok: true, value, saved: true }
    } catch (e) {
      const x = why(e)
      await refresh()
      return { ok: false, error: x.message, retime: x.code === 'slot_taken' || x.code === 'slot_unavailable' }
    }
  }
  let id = makeId()
  while (state.appointments.some((a) => a.id === id)) id = makeId()
  const value: Appointment = { ...input, id, status: 'pending', payment: 'due', fee: feeFor(doc, input.type), createdAt: new Date().toISOString(), source: 'website' }
  return { ok: true, value, saved: set({ ...state, appointments: [...state.appointments, value] }) }
}

export const setStatus = async (id: string, status: Status): Promise<Result<Appointment>> => {
  if (!SHARED) sync()
  const a = state.appointments.find((x) => x.id === id)
  if (!a) return { ok: false, error: 'This appointment no longer exists.' }
  if (a.status === 'cancelled' && status !== 'cancelled' && activeIndex(state.appointments).has(slotKey(a.doctorId, a.date, a.time))) {
    emit()
    return { ok: false, error: 'Another patient now holds this slot, so it can’t be reopened.' }
  }
  if (SHARED && (own || a.source === 'website')) {
    try {
      if (!own) {
        const value = await call<Appointment>('cancel_booking', { p_id: id, p_phone: a.patient.phone })
        remember(value)
        return { ok: true, value, saved: true }
      }
      if (a.source === 'website') await call('admin_set_status', { p_id: id, p_status: status })
      else await call('admin_set_sample', { p_id: id, p_status: status })
      await refresh()
      return { ok: true, value: state.appointments.find((x) => x.id === id) ?? a, saved: true }
    } catch (e) {
      const x = why(e)
      await refresh()
      return { ok: false, error: x.code === 'slot_taken' ? 'Another patient now holds this slot, so it can’t be reopened.' : x.message }
    }
  }
  const payment = status === 'completed' ? 'paid' : status === 'cancelled' ? (a.payment === 'paid' ? 'refunded' : 'void') : 'due'
  const value: Appointment = { ...a, status, payment }
  // A visitor cancelling a sample booking only changes it for themselves.
  if (SHARED) { open = { ...open, changes: { ...open.changes, [id]: status } }; compose(); return { ok: true, value, saved: true } }
  return { ok: true, value, saved: set({ ...state, appointments: state.appointments.map((x) => (x.id === id ? value : x)) }) }
}

/** Throws when the shared database can't be reached. */
export const findAppointment = async (id: string, phone: string): Promise<Appointment | undefined> => {
  const full = `AUR-${id.trim().toUpperCase().replace(/^AUR-?/, '')}`
  const hit = state.appointments.find((a) => a.id === full && a.patient.phone === phone)
  if (hit || !SHARED) return hit
  const a = await call<Appointment | null>('track_booking', { p_id: full, p_phone: phone })
  if (a) remember(a)
  return a ?? undefined
}
/** Deletes a website booking for good. */
export const deleteAppointment = async (id: string): Promise<string | null> => {
  if (!SHARED) {
    sync()
    set({ ...state, appointments: state.appointments.filter((a) => a.id !== id) })
    return null
  }
  try {
    await call('admin_delete', { p_id: id })
    await refresh()
    return null
  } catch (e) { return why(e).message }
}
/** Returns an error message, or null when saved. */
export const saveDoctor = async (doc: Doctor): Promise<string | null> => {
  if (SHARED) {
    try {
      await call('admin_save_doctor', { p_data: doc })
      await refresh()
      return null
    } catch (e) { return why(e).message }
  }
  sync()
  const exists = state.doctors.some((d) => d.id === doc.id)
  return set({ ...state, doctors: exists ? state.doctors.map((d) => (d.id === doc.id ? doc : d)) : [...state.doctors, doc] }) ? null : 'Saved for now, but this browser’s storage is full. Try a smaller photo.'
}
/** Returns an error message, or null when sent. */
export const addMessage = async (m: Omit<Message, 'id' | 'at'>): Promise<string | null> => {
  if (SHARED) {
    try { await call('send_message', { p_name: m.name, p_contact: m.contact, p_text: m.text }); return null } catch (e) { return why(e).message }
  }
  sync()
  set({ ...state, messages: [{ ...m, id: makeId(), at: new Date().toISOString() }, ...state.messages] })
  return null
}
/** Throws when the shared database can't be reached. */
export const subscribe = async (email: string): Promise<'added' | 'exists'> => {
  const e = email.trim().toLowerCase()
  if (SHARED) { await call('join_newsletter', { p_email: e }); return 'added' }
  sync()
  if (state.subscribers.includes(e)) return 'exists'
  set({ ...state, subscribers: [...state.subscribers, e] })
  return 'added'
}
/** Restores the sample data in this browser. Shared bookings are never touched. */
export const resetDemo = () => { if (!SHARED) set(fresh()) }

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
export const cleanPhone = (v: string) => { const d = v.replace(/\D/g, ''); return d.length === 12 && d.startsWith('91') ? d.slice(2) : d.length === 11 && d.startsWith('0') ? d.slice(1) : d }
export const isPhone = (v: string) => /^[6-9]\d{9}$/.test(cleanPhone(v))
