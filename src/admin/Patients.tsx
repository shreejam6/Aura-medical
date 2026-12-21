import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button, Empty, Modal, StatusBadge } from '../components/ui'
import { fmtDate, fmtPhone, fmtTime, inr } from '../lib/dates'
import { useStore } from '../lib/store'
import { PageHead, Panel } from './Shell'
import { patients } from './stats'

export default function Patients() {
  const s = useStore()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<'name' | 'recent' | 'visits'>('recent')
  const [max, setMax] = useState(20)
  const [open, setOpen] = useState<string | null>(null)
  const all = useMemo(() => patients(s), [s])
  const key = (p: (typeof all)[0]) => `${p.phone}|${p.name}`
  const list = useMemo(() => {
    const w = q.toLowerCase().trim()
    const digits = w.replace(/\D/g, '')
    const hits = all.filter((p) => !w || p.name.toLowerCase().includes(w) || p.email.toLowerCase().includes(w) || (digits.length > 2 && p.phone.includes(digits)))
    return sort === 'name' ? hits : [...hits].sort((a, b) => (sort === 'recent' ? b.last.localeCompare(a.last) : b.visits.length - a.visits.length))
  }, [all, q, sort])
  const p = all.find((x) => key(x) === open)
  return (
    <>
      <PageHead title="Patients" note={`${list.length} ${list.length === 1 ? 'patient' : 'patients'}`} />
      <Panel className="!p-0">
        <div className="flex flex-wrap gap-2.5 border-b border-line p-4 sm:p-5">
          <div className="relative min-w-0 flex-1 basis-64"><Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" /><input type="search" aria-label="Search patients" placeholder="Name, mobile or email" value={q} onChange={(e) => { setQ(e.target.value); setMax(20) }} className="field pl-12" /></div>
          <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="field !w-auto"><option value="recent">Latest appointment</option><option value="visits">Most appointments</option><option value="name">Name</option></select>
        </div>
        {list.length ? <ul>{list.slice(0, max).map((x) => (
          <li key={key(x)}><button onClick={() => setOpen(key(x))} className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-line px-5 py-3.5 text-left hover:bg-mist md:grid-cols-[1.4fr_1.2fr_1fr_6rem_7rem]">
            <span><span className="block font-semibold">{x.name}</span><span className="text-sm text-muted">Age {x.age}</span></span>
            <span className="text-sm text-muted max-md:order-3">+91 {fmtPhone(x.phone)}</span>
            <span className="text-sm max-md:order-2 max-md:text-right"><span className="text-muted">Latest </span>{fmtDate(x.last)}</span>
            <span className="text-sm max-md:hidden">{x.visits.length} {x.visits.length === 1 ? 'booking' : 'bookings'}</span>
            <span className="text-right font-semibold max-md:order-4">{inr(x.spent)}</span>
          </button></li>
        ))}</ul> : <div className="p-5"><Empty title={all.length ? 'No patients match' : 'No patients yet'}><p>{all.length ? 'Check the spelling, or search by mobile number.' : 'Patients appear here after their first booking.'}</p></Empty></div>}
        {list.length > max && <div className="p-4 text-center"><Button variant="outline" size="sm" onClick={() => setMax(max + 20)}>Show 20 more</Button></div>}
      </Panel>
      <Modal open={!!p} onClose={() => setOpen(null)} title={p?.name ?? ''}>
        {p && <>
          <dl>{([['Age', String(p.age)], ['Mobile', `+91 ${fmtPhone(p.phone)}`], ['Email', p.email], ['Total paid', inr(p.spent)]] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line py-2.5"><dt className="text-muted">{k}</dt><dd className="font-semibold break-all">{v}</dd></div>)}</dl>
          <h3 className="title mt-6 text-lg">Appointments</h3>
          <ul className="mt-2">{p.visits.map((a) => <li key={a.id} className="flex items-start justify-between gap-3 border-b border-line py-3 last:border-0"><span><span className="block font-semibold">{fmtDate(a.date)}, {fmtTime(a.time)}</span><span className="block text-sm text-muted">{s.doctors.find((d) => d.id === a.doctorId)?.name}</span><span className="block text-sm">{a.patient.reason}</span></span><StatusBadge status={a.status} /></li>)}</ul>
        </>}
      </Modal>
    </>
  )
}
