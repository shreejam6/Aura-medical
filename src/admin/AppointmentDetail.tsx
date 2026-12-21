import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { Button, Modal, StatusBadge, toast } from '../components/ui'
import { fmtDate, fmtLong, fmtPhone, fmtTime, inr } from '../lib/dates'
import { deleteAppointment, setStatus, useStore } from '../lib/store'
import { SHARED } from '../lib/remote'
import { PAYMENT, STATUS, VISIT, type Appointment, type Status } from '../lib/types'

export const change = async (a: Appointment, status: Status) => {
  const r = await setStatus(a.id, status)
  if (r.ok) toast(`${a.patient.name}’s appointment is now ${STATUS[status].toLowerCase()}`)
  else toast(r.error, 'bad')
}

/** Confirm and cancel buttons. Cancelling asks first because it frees the slot. */
export const QuickActions = ({ a }: { a: Appointment }) => {
  const [ask, setAsk] = useState(false)
  if (a.status !== 'pending' && a.status !== 'confirmed') return null
  return (
    <>
      <span className="flex gap-1">
        {a.status === 'pending' && <button aria-label={`Confirm ${a.patient.name}`} title="Confirm" onClick={() => change(a, 'confirmed')} className="grid size-10 place-items-center rounded-full bg-teal-100 text-teal-dark hover:bg-teal hover:text-white"><Check className="size-5" /></button>}
        <button aria-label={`Cancel ${a.patient.name}`} title="Cancel" onClick={() => setAsk(true)} className="grid size-10 place-items-center rounded-full text-alert hover:bg-alert-100"><X className="size-5" /></button>
      </span>
      <Modal open={ask} onClose={() => setAsk(false)} title="Cancel this appointment?">
        <p className="text-muted">{a.patient.name}, {fmtDate(a.date)} at {fmtTime(a.time)}. The slot will open to other patients straight away.</p>
        <div className="mt-6 flex flex-wrap gap-3"><Button variant="danger" onClick={() => { setAsk(false); change(a, 'cancelled') }}>Cancel appointment</Button><Button variant="outline" onClick={() => setAsk(false)}>Keep it</Button></div>
      </Modal>
    </>
  )
}

export const StatusSelect = ({ a, className = '' }: { a: Appointment; className?: string }) => (
  <select aria-label={`Status for ${a.patient.name}`} value={a.status} onChange={(e) => change(a, e.target.value as Status)} className={`min-h-10 rounded-xl border border-[#b9cadb] bg-white px-3 text-sm font-semibold ${className}`}>
    {(Object.keys(STATUS) as Status[]).map((k) => <option key={k} value={k}>{STATUS[k]}</option>)}
  </select>
)

/** Only website bookings can be deleted. The sample data stays. */
const Remove = ({ a, onDone }: { a: Appointment; onDone: () => void }) => {
  const [ask, setAsk] = useState(false)
  if (!ask) return <Button variant="ghost" size="sm" className="mt-3 !text-alert hover:bg-alert-100" onClick={() => setAsk(true)}>Delete booking</Button>
  const go = async () => {
    const failed = await deleteAppointment(a.id)
    if (failed) return toast(failed, 'bad')
    toast('Booking deleted')
    onDone()
  }
  return (
    <div className="mt-4 rounded-2xl bg-alert-100 p-4">
      <p>Delete this booking and {a.patient.name}’s details? This can’t be undone.</p>
      <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="danger" onClick={go}>Delete booking</Button><Button size="sm" variant="outline" onClick={() => setAsk(false)}>Keep it</Button></div>
    </div>
  )
}

export const AppointmentDetail = ({ id, onClose }: { id: string | null; onClose: () => void }) => {
  const s = useStore()
  const a = s.appointments.find((x) => x.id === id)
  const doc = s.doctors.find((d) => d.id === a?.doctorId)
  return (
    <Modal open={!!a} onClose={onClose} title={a ? `Appointment ${a.id}` : ''}>
      {a && (
        <>
          <div className="flex items-start justify-between gap-4"><div><p className="title text-2xl">{a.patient.name}</p><p className="text-muted">Age {a.patient.age}</p></div><StatusBadge status={a.status} /></div>
          <dl className="mt-4">
            {([['When', `${fmtLong(a.date)}, ${fmtTime(a.time)}`], ['Doctor', doc?.name ?? 'Removed doctor'], ['Visit', VISIT[a.type].label], ['Reason', a.patient.reason], ['Mobile', `+91 ${fmtPhone(a.patient.phone)}`], ['Email', a.patient.email], ['Fee', `${inr(a.fee)}, ${PAYMENT[a.payment].toLowerCase()}`], ['Booked from', a.source === 'website' ? 'Website' : 'Sample data']] as const).map(([k, v]) => (
              <div key={k} className="grid grid-cols-[6.5rem_1fr] gap-3 border-b border-line py-2.5"><dt className="text-muted">{k}</dt><dd className="font-medium break-words">{v}</dd></div>
            ))}
          </dl>
          <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-mist p-4"><span className="font-semibold">Change status</span><StatusSelect a={a} /></div>
          {a.source === 'website' && <Remove a={a} onDone={onClose} />}
        </>
      )}
    </Modal>
  )
}

/** Marks bookings made on the website, as opposed to the built-in sample data. */
export const WebTag = ({ a }: { a: Appointment }) =>
  !SHARED && a.source === 'website' ? <span className="ml-2 rounded-md bg-sky-100 px-1.5 py-0.5 text-xs font-semibold text-teal-dark">Website</span> : null
