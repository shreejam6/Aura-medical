import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button, StatusBadge, cx } from '../components/ui'
import { DAYS, MONTHS, fmtLong, fmtTime, iso, today } from '../lib/dates'
import { useStore } from '../lib/store'
import { STATUS, VISIT, type Appointment, type Status } from '../lib/types'
import { AppointmentDetail } from './AppointmentDetail'
import { PageHead, Panel } from './Shell'

const DOT: Record<Status, string> = { pending: 'bg-[#d99a1c]', confirmed: 'bg-[#1D5FBF]', completed: 'bg-teal', cancelled: 'bg-alert' }

export default function CalendarView() {
  const s = useStore()
  const [day, setDay] = useState(today())
  const [month, setMonth] = useState(today().slice(0, 7))
  const [doctor, setDoctor] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const map = useMemo(() => {
    const m = new Map<string, Appointment[]>()
    for (const a of s.appointments) if (a.date.startsWith(month) || a.date === day) if (!doctor || a.doctorId === doctor) m.set(a.date, [...(m.get(a.date) ?? []), a])
    return m
  }, [s.appointments, month, day, doctor])
  const [y, m] = month.split('-').map(Number)
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7
  const count = new Date(y, m, 0).getDate()
  const shift = (n: number) => setMonth(iso(new Date(y, m - 1 + n, 1)).slice(0, 7))
  const list = [...(map.get(day) ?? [])].sort((a, b) => a.time.localeCompare(b.time))
  const nav = 'grid size-11 place-items-center rounded-full ring-1 ring-line hover:bg-sky-100'
  return (
    <>
      <PageHead title="Calendar">
        <select aria-label="Doctor" value={doctor} onChange={(e) => setDoctor(e.target.value)} className="field !w-auto"><option value="">All doctors</option>{s.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
      </PageHead>
      <div className="grid items-start gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Panel className="!px-3 sm:!px-6">
          <div className="mb-4 flex items-center gap-2"><h2 className="title flex-1 pl-2 text-xl" aria-live="polite">{MONTHS[m - 1]} {y}</h2><Button size="sm" variant="ghost" onClick={() => { setMonth(today().slice(0, 7)); setDay(today()) }}>Today</Button><button aria-label="Previous month" className={nav} onClick={() => shift(-1)}><ChevronLeft className="size-5" /></button><button aria-label="Next month" className={nav} onClick={() => shift(1)}><ChevronRight className="size-5" /></button></div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => <span key={d} className="pb-1 text-center text-xs font-semibold text-muted">{DAYS[d]}</span>)}
            {Array.from({ length: lead }, (_, i) => <span key={`l${i}`} />)}
            {Array.from({ length: count }, (_, i) => {
              const d = `${month}-${String(i + 1).padStart(2, '0')}`
              const items = map.get(d) ?? []
              const on = d === day
              const booked = items.filter((a) => a.status !== 'cancelled').length
              return (
                <button key={d} aria-pressed={on} aria-label={`${fmtLong(d)}, ${booked} booked`} onClick={() => setDay(d)} className={cx('flex min-h-16 flex-col rounded-xl p-1.5 text-left transition-colors sm:min-h-23 sm:p-2.5', on ? 'bg-navy text-white' : items.length ? 'bg-mist hover:bg-sky-100' : 'text-muted hover:bg-mist', d === today() && !on && 'ring-2 ring-navy/40 ring-inset')}>
                  <span className="text-sm font-semibold">{i + 1}</span>
                  {items.length > 0 && <><span className="mt-auto text-xs sm:text-sm"><b>{booked}</b><span className="max-sm:hidden xl:max-2xl:hidden"> booked</span></span><span className="mt-1 flex h-1.5 gap-0.5" aria-hidden>{(Object.keys(DOT) as Status[]).map((k) => { const n = items.filter((a) => a.status === k).length; return n ? <span key={k} className={cx('rounded-full', DOT[k], on && 'ring-1 ring-white/50')} style={{ flex: n }} /> : null })}</span></>}
                </button>
              )
            })}
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 pl-2 text-sm text-muted">{(Object.keys(DOT) as Status[]).map((k) => <li key={k} className="flex items-center gap-2"><span className={cx('h-1.5 w-4 rounded-full', DOT[k])} />{STATUS[k]}</li>)}</ul>
        </Panel>
        <Panel title={fmtLong(day)}>
          {list.length ? <ul className="max-h-[38rem] overflow-y-auto pr-1">{list.map((a) => <li key={a.id}><button onClick={() => setOpen(a.id)} className="grid w-full grid-cols-[4.8rem_1fr_auto] items-center gap-3 border-b border-line py-3 text-left hover:bg-mist"><span className="text-sm font-semibold">{fmtTime(a.time)}</span><span className="min-w-0"><span className="block truncate font-semibold">{a.patient.name}</span><span className="block truncate text-sm text-muted">{s.doctors.find((d) => d.id === a.doctorId)?.name}, {VISIT[a.type].short.toLowerCase()}</span></span><StatusBadge status={a.status} /></button></li>)}</ul> : <p className="py-10 text-center text-muted">Nothing is booked this day.</p>}
        </Panel>
      </div>
      <AppointmentDetail id={open} onClose={() => setOpen(null)} />
    </>
  )
}
