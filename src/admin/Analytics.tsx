import { useMemo, useState } from 'react'
import { DAYS, fmtTime, inr, parse, today } from '../lib/dates'
import { useStore } from '../lib/store'
import { SHARED } from '../lib/remote'
import { PageHead, Panel } from './Shell'
import { Ranked, RevenueChart, Toggle, VisitsChart, WithTable } from './charts'
import { byMonth, byWeek, countedOn, revenue } from './stats'

export default function Analytics() {
  const s = useStore()
  const [span, setSpan] = useState<'week' | 'month'>('week')
  const [doctor, setDoctor] = useState('')
  const v = useMemo(() => {
    const data = span === 'month' ? byMonth(s, 6, doctor) : byWeek(s, 12, doctor)
    const past = s.appointments.filter((a) => countedOn(a) <= today() && (!doctor || a.doctorId === doctor))
    const done = past.filter((a) => a.status === 'completed')
    const closed = done.length + past.filter((a) => a.status === 'cancelled').length
    const byDoc = s.doctors.map((d) => ({ name: d.name, value: revenue(s.appointments.filter((a) => a.doctorId === d.id)), note: d.specialty })).sort((a, b) => b.value - a.value)
    const count = new Map<string, number>()
    const wd = [0, 0, 0, 0, 0, 0, 0]
    for (const a of done) { count.set(a.time, (count.get(a.time) ?? 0) + 1); wd[parse(a.date).getDay()]++ }
    const times = [...count].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t, value]) => ({ name: fmtTime(t), value }))
    const days = [1, 2, 3, 4, 5, 6].map((d) => ({ name: DAYS[d], value: wd[d] }))
    return { data, byDoc, times, days, total: revenue(past), done: done.length, avg: done.length ? Math.round(revenue(done) / done.length) : 0, cancel: closed ? Math.round(((closed - done.length) / closed) * 100) : 0 }
  }, [s, span, doctor])
  return (
    <>
      <PageHead title="Analytics" note={SHARED ? 'Counts bookings once you mark them completed.' : 'Last six months of sample data, plus anything booked in this demo.'}>
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Doctor" value={doctor} onChange={(e) => setDoctor(e.target.value)} className="field !w-auto"><option value="">All doctors</option>{s.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
          <Toggle label="Period" value={span} onChange={setSpan} options={[['week', 'Weekly'], ['month', 'Monthly']]} />
        </div>
      </PageHead>
      <dl className="mb-5 grid grid-cols-2 gap-6 rounded-3xl bg-white p-6 ring-1 ring-line lg:grid-cols-4">
        {([[SHARED ? 'Revenue' : 'Revenue, six months', inr(v.total)], ['Completed visits', v.done.toLocaleString('en-IN')], ['Average per visit', inr(v.avg)], ['Cancelled', `${v.cancel}%`]] as const).map(([k, n]) => <div key={k} className="flex flex-col-reverse justify-end"><dt className="mt-1 text-sm text-muted">{k}</dt><dd className="title text-2xl sm:text-3xl">{n}</dd></div>)}
      </dl>
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title={`Revenue by ${span}`}><WithTable data={v.data}><RevenueChart data={v.data} /></WithTable><p className="text-sm text-muted">The lighter bar is the current {span}, still in progress.</p></Panel>
        <Panel title={`Completed visits by ${span}`}><WithTable data={v.data}><VisitsChart data={v.data} /></WithTable></Panel>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Panel title="Revenue by doctor"><Ranked rows={v.byDoc} format={inr} /></Panel>
        <Panel title="Visits by weekday"><Ranked rows={v.days} format={String} /></Panel>
        <Panel title="Busiest times"><Ranked rows={v.times} format={String} /></Panel>
      </div>
    </>
  )
}
