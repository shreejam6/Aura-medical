import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Empty, StatusBadge } from '../components/ui'
import { fmtDate, fmtPhone, fmtTime, inr, today } from '../lib/dates'
import { useStore } from '../lib/store'
import { STATUS, VISIT, type Status, type VisitType } from '../lib/types'
import { AppointmentDetail, QuickActions, StatusSelect, WebTag } from './AppointmentDetail'
import { PageHead, Panel } from './Shell'

const PER = 12

export default function Appointments() {
  const s = useStore()
  const [q, setQ] = useSearchParams()
  const [open, setOpen] = useState<string | null>(null)
  const get = (k: string, d = '') => q.get(k) ?? d
  const text = get('q'), status = get('status'), doctor = get('doctor'), type = get('type'), when = get('when', 'upcoming')
  const put = (k: string, v: string) => setQ((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); return n }, { replace: true })
  const names = useMemo(() => new Map(s.doctors.map((d) => [d.id, d.name])), [s.doctors])

  const list = useMemo(() => {
    const t = today()
    const w = text.toLowerCase().trim()
    const digits = w.replace(/\D/g, '')
    return s.appointments
      .filter((a) => (when === 'all' ? true : when === 'today' ? a.date === t : when === 'past' ? a.date < t : a.date >= t))
      .filter((a) => (!status || a.status === status) && (!doctor || a.doctorId === doctor) && (!type || a.type === type))
      .filter((a) => !w || a.patient.name.toLowerCase().includes(w) || a.id.toLowerCase().includes(w) || (digits.length > 2 && a.patient.phone.includes(digits)) || (names.get(a.doctorId) ?? '').toLowerCase().includes(w))
      .sort((a, b) => {
        // Bookings made on the website come first, newest at the top, so they never sink below the sample data.
        const web = Number(b.source === 'website') - Number(a.source === 'website')
        if (web) return web
        if (a.source === 'website') return b.createdAt.localeCompare(a.createdAt)
        return (a.date + a.time).localeCompare(b.date + b.time) * (when === 'past' || (when === 'all' && status !== 'pending') ? -1 : 1)
      })
  }, [s.appointments, text, status, doctor, type, when, names])
  const pages = Math.max(1, Math.ceil(list.length / PER))
  const page = Math.min(pages, Math.max(1, Number(get('page', '1')) || 1))
  const rows = list.slice((page - 1) * PER, page * PER)

  const sel = 'field !w-[calc(50%-0.3125rem)] min-w-0 text-[0.95rem] sm:!w-auto'
  return (
    <>
      <PageHead title="Appointments" note={`${list.length.toLocaleString('en-IN')} ${list.length === 1 ? 'appointment' : 'appointments'} shown`} />
      <Panel className="!p-0">
        <div className="flex flex-wrap gap-2.5 border-b border-line p-4 sm:p-5">
          <div className="relative w-full lg:w-auto lg:flex-1"><Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" /><input type="search" aria-label="Search appointments" placeholder="Patient, ID, mobile or doctor" value={text} onChange={(e) => put('q', e.target.value)} className="field pl-12" /></div>
          <select aria-label="When" className={sel} value={when} onChange={(e) => put('when', e.target.value)}><option value="upcoming">Today onwards</option><option value="today">Today</option><option value="past">Past</option><option value="all">All dates</option></select>
          <select aria-label="Status" className={sel} value={status} onChange={(e) => put('status', e.target.value)}><option value="">Any status</option>{(Object.keys(STATUS) as Status[]).map((k) => <option key={k} value={k}>{STATUS[k]}</option>)}</select>
          <select aria-label="Doctor" className={sel} value={doctor} onChange={(e) => put('doctor', e.target.value)}><option value="">All doctors</option>{s.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
          <select aria-label="Visit type" className={sel} value={type} onChange={(e) => put('type', e.target.value)}><option value="">Any visit</option>{(Object.keys(VISIT) as VisitType[]).map((k) => <option key={k} value={k}>{VISIT[k].short}</option>)}</select>
        </div>
        {rows.length ? (
          <>
            <div className="relative hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[0.95rem]">
                <thead className="text-sm text-muted"><tr>{['Patient', 'When', 'Doctor', 'Visit', 'Fee', 'Status', ''].map((h, i) => <th key={i} className="px-3 py-3 font-medium first:pl-6">{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
                <tbody>{rows.map((a) => (
                  <tr key={a.id} className="border-t border-line hover:bg-mist">
                    <td className="py-2.5 pr-3 pl-6"><button onClick={() => setOpen(a.id)} className="rounded-lg text-left hover:text-teal"><span className="block font-semibold whitespace-nowrap">{a.patient.name}</span><span className="block text-sm text-muted">{a.id}<WebTag a={a} /></span></button></td>
                    <td className="px-2.5 whitespace-nowrap">{fmtDate(a.date)}<span className="block text-sm text-muted">{fmtTime(a.time)}</span></td>
                    <td className="px-2.5 whitespace-nowrap">{names.get(a.doctorId) ?? 'Removed doctor'}</td>
                    <td className="px-2.5 whitespace-nowrap">{VISIT[a.type].short}</td>
                    <td className="px-3">{inr(a.fee)}</td>
                    <td className="px-3"><StatusBadge status={a.status} /></td>
                    <td className="py-2 pr-4 pl-1"><span className="flex items-center justify-end gap-2"><QuickActions a={a} /><StatusSelect a={a} /></span></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <ul className="md:hidden">{rows.map((a) => (
              <li key={a.id} className="border-b border-line p-4">
                <button onClick={() => setOpen(a.id)} className="flex w-full items-start justify-between gap-3 text-left"><span><span className="block font-semibold">{a.patient.name}<WebTag a={a} /></span><span className="block text-sm text-muted">{fmtDate(a.date)}, {fmtTime(a.time)}</span><span className="block text-sm text-muted">{names.get(a.doctorId)}, +91 {fmtPhone(a.patient.phone)}</span></span><StatusBadge status={a.status} /></button>
                <div className="mt-3 flex items-center justify-between"><StatusSelect a={a} /><QuickActions a={a} /></div>
              </li>
            ))}</ul>
            <div className="flex items-center justify-between gap-3 border-t border-line p-4 text-sm"><span className="text-muted">Page {page} of {pages}</span><span className="flex gap-2"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => put('page', String(page - 1))}><ChevronLeft className="size-4" />Previous</Button><Button size="sm" variant="outline" disabled={page >= pages} onClick={() => put('page', String(page + 1))}>Next<ChevronRight className="size-4" /></Button></span></div>
          </>
        ) : <div className="p-5">{s.appointments.length ? <Empty title="No appointments match"><p>Try another date range or clear the filters.</p><Button className="mt-5" onClick={() => setQ({ when: 'all' }, { replace: true })}>Clear filters</Button></Empty> : <Empty title="No appointments yet"><p>Bookings from the website appear here.</p></Empty>}</div>}
      </Panel>
      <AppointmentDetail id={open} onClose={() => setOpen(null)} />
    </>
  )
}
