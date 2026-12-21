import { motion } from 'framer-motion'
import { Check, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AppointmentActions } from '../components/AppointmentActions'
import { Head } from '../components/home/Head'
import { Button, DoctorPhoto, Field, LinkButton, Modal, StatusBadge, cx, toast } from '../components/ui'
import { fmtDate, fmtLong, fmtTime, inr, nowTime, today } from '../lib/dates'
import { cleanPhone, findAppointment, isPhone, setStatus, useStore } from '../lib/store'
import { SHARED } from '../lib/remote'
import { PAYMENT, VISIT, type Appointment } from '../lib/types'

const Progress = ({ a }: { a: Appointment }) => {
  const steps = a.status === 'cancelled' ? ['Requested', 'Cancelled'] : ['Requested', 'Confirmed by clinic', 'Visit completed']
  const at = a.status === 'cancelled' ? 2 : { pending: 1, confirmed: 2, completed: 3 }[a.status]
  return (
    <ol className="flex">
      {steps.map((l, i) => {
        const on = i < at
        const bad = l === 'Cancelled'
        return (
          <li key={l} aria-current={i === at - 1 ? 'step' : undefined} className="relative flex-1 text-center text-sm">
            {i > 0 && <span className={cx('absolute top-4 right-1/2 h-1 w-full -translate-y-1/2', on ? (bad ? 'bg-alert' : 'bg-teal') : 'bg-sky-100')} />}
            <span className={cx('relative z-10 mx-auto grid size-8 place-items-center rounded-full', on ? (bad ? 'bg-alert text-white' : 'bg-teal text-white') : 'bg-white ring-4 ring-sky-100 ring-inset')}>{on && (bad ? <X className="size-4" /> : <Check className="size-4" strokeWidth={3} />)}</span>
            <span className={cx('mt-2 block px-1', on ? 'font-semibold' : 'text-muted')}>{l}</span>
          </li>
        )
      })}
    </ol>
  )
}

export default function Track() {
  const s = useStore()
  const [q] = useSearchParams()
  const [id, setId] = useState(q.get('id') ?? '')
  const [phone, setPhone] = useState('')
  const [err, setErr] = useState<{ id?: string; phone?: string; form?: string }>({})
  const [found, setFound] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [ask, setAsk] = useState(false)
  const appt = s.appointments.find((a) => a.id === found)
  const doc = appt && s.doctors.find((d) => d.id === appt.doctorId)
  const upcoming = appt && (appt.date > today() || (appt.date === today() && appt.time > nowTime()))

  const look = async (i: string, p: string) => {
    const e: typeof err = {}
    if (!/^(AUR-?)?[A-Z0-9]{6}$/i.test(i.trim())) e.id = 'IDs look like AUR-7KM2QX'
    if (!isPhone(p)) e.phone = 'Enter the 10-digit number used when booking'
    let hit: Appointment | undefined
    if (!Object.keys(e).length) {
      setBusy(true)
      try { hit = await findAppointment(i, cleanPhone(p)) } catch (x) { e.form = (x as Error).message }
      setBusy(false)
    }
    if (!Object.keys(e).length && !hit) e.form = 'No booking matches that ID and mobile number. Check both and try again.'
    setErr(e)
    setFound(hit?.id ?? null)
  }
  const sample = () => {
    const a = s.appointments.filter((x) => x.source === 'sample' && x.status === 'confirmed' && x.date > today()).sort((x, y) => x.date.localeCompare(y.date))[0]
    if (!a) return toast('No sample bookings are left. Make one from the booking page.', 'bad')
    setId(a.id)
    setPhone(a.patient.phone)
    void look(a.id, a.patient.phone)
  }
  const cancel = async () => {
    if (!appt) return
    setAsk(false)
    const r = await setStatus(appt.id, 'cancelled')
    toast(r.ok ? 'Appointment cancelled. The slot is open again.' : r.error, r.ok ? 'good' : 'bad')
  }
  return (
    <div className="-mt-22 bg-[linear-gradient(180deg,#cfe5f8,#fff_36rem)] pt-34 pb-24 md:pt-40">
      <div className="wrap grid items-start gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
        <div>
          <Head as="h1" title="Track your booking">See its status, download the receipt or cancel.</Head>
          <form noValidate onSubmit={(e: FormEvent) => { e.preventDefault(); void look(id, phone) }} className="glass mt-8 grid gap-4 rounded-[2rem] p-6">
            <Field label="Appointment ID" error={err.id}>{(a) => <input {...a} className="field uppercase placeholder:normal-case" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="AUR-7KM2QX" value={id} onChange={(e) => { setId(e.target.value); setErr({}) }} />}</Field>
            <Field label="Mobile number" error={err.phone}>{(a) => <input {...a} type="tel" inputMode="tel" autoComplete="off" className="field" value={phone} onChange={(e) => { setPhone(e.target.value); setErr({}) }} />}</Field>
            {err.form && <p role="alert" className="rounded-xl bg-alert-100 px-4 py-3 text-sm font-medium text-alert">{err.form}</p>}
            <Button type="submit" disabled={busy}>{busy ? 'Looking' : 'Find my booking'}</Button>
            {!SHARED && <Button variant="ghost" size="sm" onClick={sample}>Show me a sample booking</Button>}
          </form>
        </div>
        {appt && doc ? (
          <motion.section key={appt.id} aria-label="Booking details" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="overflow-hidden rounded-[2rem] bg-white shadow-lift ring-1 ring-line">
            <div className="flex flex-wrap items-center gap-5 p-6 sm:p-8"><DoctorPhoto doc={doc} eager className="size-20 rounded-2xl" /><div className="flex-1 max-sm:min-w-[calc(100%-6.25rem)]"><p className="title text-2xl sm:text-3xl">{fmtDate(appt.date)}, {fmtTime(appt.time)}</p><p className="mt-1 text-muted">{doc.name}, {doc.specialty}</p></div><StatusBadge status={appt.status} /></div>
            <div className="border-y border-line bg-mist px-3 py-6 sm:px-8"><Progress a={appt} /></div>
            <dl className="px-6 py-2 sm:px-8">{([['Appointment ID', appt.id], ['Patient', appt.patient.name], ['Date', fmtLong(appt.date)], ['Visit', VISIT[appt.type].label], ['Fee', inr(appt.fee)], ['Payment', PAYMENT[appt.payment]]] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line py-3.5 last:border-0"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}</dl>
            <div className="flex flex-wrap gap-3 p-6 pt-2 sm:p-8 sm:pt-2">
              <AppointmentActions appt={appt} doc={doc} />
              {upcoming && (appt.status === 'pending' || appt.status === 'confirmed') && <Button variant="ghost" className="!text-alert hover:bg-alert-100" onClick={() => setAsk(true)}>Cancel appointment</Button>}
              {appt.status === 'cancelled' && doc.active && <LinkButton variant="outline" to={`/book?doctor=${doc.id}`}>Book again</LinkButton>}
            </div>
            <Modal open={ask} onClose={() => setAsk(false)} title="Cancel this appointment?">
              <p className="leading-relaxed text-muted">{fmtLong(appt.date)}, {fmtTime(appt.time)} with {doc.name}. The slot will open to other patients straight away.</p>
              <div className="mt-6 flex flex-wrap gap-3"><Button variant="danger" onClick={cancel}>Cancel appointment</Button><Button variant="outline" onClick={() => setAsk(false)}>Keep it</Button></div>
            </Modal>
          </motion.section>
        ) : (
          <div className="hidden min-h-80 place-items-center rounded-[2rem] border border-dashed border-[#b4c8db] p-10 text-center text-muted lg:grid lg:h-full"><p className="max-w-xs text-lg">Your booking will appear here once you enter its ID and mobile number.</p></div>
        )}
      </div>
    </div>
  )
}
