import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { StatusBadge, cx } from '../components/ui'
import { fmtDate, fmtLong, fmtTime, inr, today } from '../lib/dates'
import { useStore } from '../lib/store'
import { SHARED } from '../lib/remote'
import { VISIT } from '../lib/types'
import { AppointmentDetail, QuickActions } from './AppointmentDetail'
import { PageHead, Panel } from './Shell'
import { RevenueChart, Toggle, WithTable } from './charts'
import { byMonth, byWeek, monthDelta } from './stats'

export default function Overview() {
  const s = useStore()
  const [open, setOpen] = useState<string | null>(null)
  const [span, setSpan] = useState<'week' | 'month'>('month')
  const t = today()
  const count = (f: (a: (typeof s.appointments)[0]) => boolean) => s.appointments.filter(f).length
  const todays = s.appointments.filter((a) => a.date === t && a.status !== 'cancelled').sort((a, b) => a.time.localeCompare(b.time))
  const waiting = s.appointments.filter((a) => a.status === 'pending').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const web = s.appointments.filter((a) => a.source === 'website').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const data = useMemo(() => (span === 'month' ? byMonth(s) : byWeek(s)), [s, span])
  const rev = useMemo(() => monthDelta(s), [s])
  const name = (id: string) => s.doctors.find((d) => d.id === id)?.name ?? 'Removed doctor'
  const tiles: [string, number, string][] = [
    ['Total appointments', s.appointments.length, '/admin/appointments?when=all'],
    ['Pending', waiting.length, '/admin/appointments?status=pending&when=all'],
    ['Completed', count((a) => a.status === 'completed'), '/admin/appointments?status=completed&when=all'],
    ['Cancelled', count((a) => a.status === 'cancelled'), '/admin/appointments?status=cancelled&when=all'],
    ['Total doctors', s.doctors.length, '/admin/doctors'],
  ]
  return (
    <>
      <PageHead title="Overview" note={fmtLong(t)} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_2.2fr]">
        <Link to="/admin/appointments?when=today" className="rounded-3xl bg-navy p-6 text-white transition-colors hover:bg-[#14305f]"><p className="text-white/80">Today’s appointments</p><p className="title mt-2 text-5xl">{todays.length}</p><p className="mt-2 text-sm text-white/80">{todays.filter((a) => a.status === 'completed').length} completed, {count((a) => a.date > t && a.status !== 'cancelled')} booked for later days</p></Link>
        <Link to="/admin/analytics" className="rounded-3xl bg-teal p-6 text-white transition-colors hover:bg-teal-dark"><p className="text-white/90">Revenue this month</p><p className="title mt-2 text-4xl xl:text-[2.6rem]">{inr(rev.now)}</p><p className="mt-2 text-sm text-white/90">{rev.pct === null ? 'No earlier month to compare' : `${rev.pct >= 0 ? 'Up' : 'Down'} ${Math.abs(rev.pct)}% on the same days in ${rev.prevName}`}</p></Link>
        <div className="grid grid-cols-2 content-center gap-x-4 gap-y-5 rounded-3xl bg-white p-6 ring-1 ring-line sm:col-span-2 sm:grid-cols-5 xl:col-span-1">
          {tiles.map(([l, n, to]) => <Link key={l} to={to} className="group rounded-xl"><p className="title text-3xl group-hover:text-teal">{n.toLocaleString('en-IN')}</p><p className="mt-1 text-sm leading-snug text-muted">{l}</p></Link>)}
        </div>
      </div>
      <div className="mt-5">
        <Panel title="New bookings from the website" action={web.length > 0 && <Link to="/admin/appointments?when=all" className="text-sm font-semibold text-teal-dark underline underline-offset-4">See all {web.length}</Link>}>
          {web.length ? <ul>{web.slice(0, 5).map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 border-b border-line py-3 last:border-0">
              <button onClick={() => setOpen(a.id)} className="min-w-0 flex-1 rounded-lg text-left hover:text-teal"><span className="block truncate font-semibold">{a.patient.name}</span><span className="block text-sm text-muted">{fmtDate(a.date)}, {fmtTime(a.time)}, {name(a.doctorId)}</span></button>
              <StatusBadge status={a.status} /><QuickActions a={a} />
            </li>
          ))}</ul> : <p className="py-4 text-muted">{SHARED ? 'No website bookings yet. New ones appear here within a few seconds, from any device.' : 'No website bookings in this browser yet. Bookings made on another device or at another web address don’t appear here.'}</p>}
        </Panel>
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Panel title={SHARED ? 'Revenue' : 'Revenue, sample data'} action={<Toggle label="Period" value={span} onChange={setSpan} options={[['week', 'Weekly'], ['month', 'Monthly']]} />}><WithTable data={data}><RevenueChart data={data} height={280} /></WithTable></Panel>
        <Panel title="Waiting for confirmation" action={<Link to="/admin/appointments?status=pending&when=all" className="text-sm font-semibold text-teal-dark underline underline-offset-4">See all {waiting.length}</Link>}>
          {waiting.length ? <ul>{waiting.slice(0, 5).map((a) => (
            <li key={a.id} className="flex items-center gap-2 border-b border-line py-2.5 last:border-0">
              <button onClick={() => setOpen(a.id)} className="min-w-0 flex-1 rounded-lg text-left hover:text-teal"><span className="block truncate font-semibold">{a.patient.name}</span><span className="block truncate text-sm text-muted">{fmtDate(a.date)}, {fmtTime(a.time)}, {name(a.doctorId)}</span></button>
              <QuickActions a={a} />
            </li>
          ))}</ul> : <p className="py-8 text-center text-muted">All caught up. New requests will appear here.</p>}
        </Panel>
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Today’s schedule">
          {todays.length ? <ul className="max-h-[26rem] overflow-y-auto pr-1">{todays.map((a) => (
            <li key={a.id}><button onClick={() => setOpen(a.id)} className="grid w-full grid-cols-[5.2rem_1fr_auto] items-center gap-3 border-b border-line py-3 text-left hover:bg-mist"><span className={cx('text-sm font-semibold', a.status === 'completed' && 'text-muted')}>{fmtTime(a.time)}</span><span className="min-w-0"><span className="block truncate font-semibold">{a.patient.name}</span><span className="block truncate text-sm text-muted">{name(a.doctorId)}, {VISIT[a.type].short.toLowerCase()}</span></span><StatusBadge status={a.status} /></button></li>
          ))}</ul> : <p className="py-8 text-center text-muted">Nothing is booked today.</p>}
        </Panel>
        <Panel title="Website messages">
          {s.messages.length ? <ul className="max-h-[26rem] overflow-y-auto">{s.messages.map((m) => <li key={m.id} className="border-b border-line py-3 last:border-0"><p className="font-semibold">{m.name}</p><p className="text-sm text-muted">{m.contact}</p><p className="mt-1 break-words">{m.text}</p></li>)}</ul> : <p className="py-8 text-center text-muted">Messages from the contact form will appear here.</p>}
          <p className="mt-3 text-sm text-muted">{s.subscribers.length} newsletter {s.subscribers.length === 1 ? 'subscriber' : 'subscribers'}</p>
        </Panel>
      </div>
      <AppointmentDetail id={open} onClose={() => setOpen(null)} />
    </>
  )
}
