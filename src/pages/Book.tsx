import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Building2, Check, RotateCcw, Video } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AppointmentActions } from '../components/AppointmentActions'
import { Ring } from '../components/AuraDial'
import { Calendar, maxDate } from '../components/Calendar'
import { NextOpen } from '../components/DoctorCard'
import { SlotGrid } from '../components/SlotGrid'
import { Button, DoctorPhoto, Field, LinkButton, StatusBadge, cx, toast } from '../components/ui'
import { SPECIALTIES } from '../data/doctors'
import { fmtDate, fmtLong, fmtPhone, fmtTime, inr } from '../lib/dates'
import { BOOKING_WINDOW, book, cleanPhone, feeFor, getState, isEmail, isPhone, openCount, slotsFor, useStore } from '../lib/store'
import { PAYMENT, VISIT, type Appointment, type Doctor, type VisitType } from '../lib/types'

const STEPS = ['Specialty', 'Doctor', 'Visit type', 'Date', 'Time', 'Your details', 'Review', 'Confirm']
const TITLES = ['What do you need help with?', 'Choose your doctor', 'How would you like to meet?', 'Pick a day', 'Pick a time', 'Who is the visit for?', 'Check the details', 'Confirm your booking']
const ICON = { clinic: Building2, video: Video, followup: RotateCcw }
type Details = { name: string; phone: string; email: string; age: string; reason: string }
const BLANK: Details = { name: '', phone: '', email: '', age: '', reason: '' }

const validate = (d: Details) => {
  const e: Partial<Details> = {}
  if (!/^[\p{L}][\p{L}\p{M} .'’-]{1,}$/u.test(d.name.trim())) e.name = 'Enter the patient’s full name'
  if (!isPhone(d.phone)) e.phone = 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9'
  if (!isEmail(d.email)) e.email = 'Enter an email address like name@example.com'
  if (!/^\d{1,3}$/.test(d.age.trim()) || +d.age < 1 || +d.age > 120) e.age = 'Enter an age from 1 to 120'
  if (d.reason.trim().length < 5) e.reason = 'Tell the doctor briefly why you’re coming'
  return e
}

const Choice = ({ on, onClick, children, className }: { on: boolean; onClick: () => void; children: ReactNode; className?: string }) => (
  <button aria-pressed={on} onClick={onClick} className={cx('relative rounded-3xl p-5 text-left transition-[background-color,box-shadow] duration-200', on ? 'bg-teal-100 ring-2 ring-teal' : 'bg-white ring-1 ring-line hover:bg-mist hover:ring-sky-300', className)}>
    {on && <span className="absolute top-4 right-4 grid size-6 place-items-center rounded-full bg-teal text-white"><Check className="size-4" /></span>}
    {children}
  </button>
)

export default function Book() {
  const s = useStore()
  const [q] = useSearchParams()
  const doctors = s.doctors.filter((d) => d.active)
  const [init] = useState(() => {
    const doc = doctors.find((d) => d.id === q.get('doctor'))
    const date = q.get('date')
    const slot = doc && date && /^\d{4}-\d\d-\d\d$/.test(date) && date <= maxDate(BOOKING_WINDOW) ? slotsFor(s, doc, date).find((x) => x.time === q.get('time') && x.state === 'open') : undefined
    const spec = doc?.specialty ?? doctors.find((d) => d.specialty === q.get('specialty'))?.specialty ?? null
    return { spec, doctorId: doc?.id ?? null, date: slot ? date : null, time: slot?.time ?? null, step: doc ? 3 : spec ? 2 : 1 }
  })
  const [step, setStep] = useState(init.step)
  const [spec, setSpec] = useState<string | null>(init.spec)
  const [doctorId, setDoctorId] = useState<string | null>(init.doctorId)
  const [type, setType] = useState<VisitType | null>(null)
  const [date, setDate] = useState<string | null>(init.date)
  const [time, setTime] = useState<string | null>(init.time)
  const [details, setDetails] = useState<Details>(BLANK)
  const [errors, setErrors] = useState<Partial<Details>>({})
  const [agree, setAgree] = useState(false)
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState<Appointment | null>(null)
  const head = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)
  const doc = doctors.find((d) => d.id === doctorId) ?? null

  useEffect(() => {
    if (first.current) { first.current = false; return }
    head.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step, done])

  const filled = [!!spec, !!doc, !!type, !!date, !!time, Object.keys(validate(details)).length === 0, step > 7, false]
  /** Moves to the next step that still needs an answer, so prefilled choices are skipped. */
  const next = (from: number, has: boolean[] = filled) => {
    let n = from + 1
    while (n < 6 && has[n - 1]) n++
    setStep(n)
  }
  const pickSpec = (v: string) => {
    const same = v === spec
    setSpec(v)
    if (!same) { setDoctorId(null); setDate(null); setTime(null) }
    setStep(2)
  }
  const pickDoctor = (d: Doctor) => {
    const same = d.id === doctorId
    setDoctorId(d.id)
    if (!same) { setDate(null); setTime(null) }
    next(2, [true, true, !!type, same && !!date, same && !!time])
  }
  const pickType = (t: VisitType) => { setType(t); next(3, [true, true, true, !!date, !!time]) }
  const pickDate = (d: string) => { if (d !== date) setTime(null); setDate(d); setStep(5) }
  const pickTime = (t: string) => { setTime(t); setStep(filled[5] ? 7 : 6) }
  const submitDetails = (e?: FormEvent) => {
    e?.preventDefault()
    const x = validate(details)
    setErrors(x)
    if (Object.keys(x).length) {
      setTimeout(() => document.querySelector<HTMLElement>('#details [aria-invalid=true]')?.focus())
      return
    }
    setStep(7)
  }
  const confirm = async () => {
    if (sending || !doc || !type || !date || !time || Object.keys(validate(details)).length) return
    setSending(true)
    const r = await book({ doctorId: doc.id, type, date, time, patient: { name: details.name.trim().replace(/\s+/g, ' '), phone: cleanPhone(details.phone), email: details.email.trim(), age: +details.age, reason: details.reason.trim() } })
    setSending(false)
    if (!r.ok) {
      toast(r.error, 'bad')
      if (!r.retime) return
      setTime(null)
      setStep(slotsFor(getState(), doc, date).some((x) => x.state === 'open') ? 5 : 4)
      return
    }
    if (!r.saved) toast('Booked, but this browser won’t save it. It will be lost when you close the tab.', 'bad')
    setDone(r.value)
  }
  const level = useMemo(() => (d: string) => {
    if (!doc) return null
    const all = slotsFor(s, doc, d)
    return all.length ? openCount(s, doc, d) / all.length : null
  }, [s, doc])

  if (done && doc) return <Confirmed appt={s.appointments.find((a) => a.id === done.id) ?? done} doc={doc} headRef={head} />

  const put = (k: keyof Details) => (e: { target: { value: string } }) => { setDetails({ ...details, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }) }
  const chosen: [string, string | null, number][] = [
    ['Doctor', doc?.name ?? null, 2],
    ['Visit', type ? VISIT[type].label : null, 3],
    ['Date', date ? fmtDate(date) : null, 4],
    ['Time', time ? fmtTime(time) : null, 5],
    ['Patient', filled[5] ? `${details.name.trim()}, ${details.age}` : null, 6],
  ]
  const primary = step === 6 ? <Button onClick={() => submitDetails()}>Review booking</Button>
    : step === 7 ? <Button onClick={() => setStep(8)}>Looks right</Button>
      : step === 8 ? <Button variant="teal" disabled={!agree || sending} onClick={confirm}>{sending ? 'Booking' : 'Confirm booking'}</Button>
        : filled[step - 1] ? <Button onClick={() => next(step)}>Continue</Button> : null

  return (
    <div className="-mt-22 bg-[linear-gradient(180deg,#dcecf9,#f3f8fd_28rem)] pt-28 pb-32 lg:pb-24">
      <div className="wrap grid items-start gap-8 lg:grid-cols-[1fr_21rem]">
        <div className="min-w-0">
          <div className="flex items-center gap-4">
            <Ring value={step - 1} total={8} className="size-16 shrink-0"><span className="title text-xl">{step}</span></Ring>
            <div>
              <p className="text-sm font-semibold text-muted">Step {step} of 8, {STEPS[step - 1].toLowerCase()}</p>
              <h1 ref={head} tabIndex={-1} className="title text-[1.7rem] outline-none sm:text-4xl">{TITLES[step - 1]}</h1>
            </div>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={step} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -18 }} transition={{ duration: 0.18 }} className="mt-7">
              {step === 1 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {[...new Set(doctors.map((d) => d.specialty))].map((n) => {
                    const info = SPECIALTIES.find((x) => x.name === n)
                    return <Choice key={n} on={spec === n} onClick={() => pickSpec(n)} className="flex flex-col justify-start"><span className="title block pr-8 text-xl">{info?.plain ?? n}</span><span className="mt-1 block text-muted">{n}</span>{info && <span className="mt-4 block text-sm leading-relaxed text-muted">{info.treats.slice(0, 3).join(', ')}</span>}</Choice>
                  })}
                </div>
              )}
              {step === 2 && (
                <div className="grid gap-3">
                  {doctors.filter((d) => d.specialty === spec).map((d) => (
                    <Choice key={d.id} on={doctorId === d.id} onClick={() => pickDoctor(d)} className="flex items-center gap-4 sm:gap-6">
                      <DoctorPhoto doc={d} eager className="size-24 shrink-0 rounded-2xl sm:size-32" />
                      <span className="min-w-0"><span className="title block pr-6 text-xl">{d.name}</span><span className="block text-sm text-muted">{d.qualifications}</span><span className="mt-2 block text-sm">{d.experience} years, {inr(d.fee)}</span><span className="block text-sm text-muted">{d.languages.join(', ')}</span><span className="mt-2 block"><NextOpen doc={d} /></span></span>
                    </Choice>
                  ))}
                </div>
              )}
              {step === 3 && doc && (
                <div className="grid gap-3">
                  {(Object.keys(VISIT) as VisitType[]).map((t) => {
                    const I = ICON[t]
                    return <Choice key={t} on={type === t} onClick={() => pickType(t)} className="flex items-start gap-4"><I className="mt-0.5 size-7 shrink-0 text-teal" /><span className="flex-1 pr-7"><span className="flex flex-wrap justify-between gap-x-4"><span className="title text-xl">{VISIT[t].label}</span><span className="font-semibold">{inr(feeFor(doc, t))}</span></span><span className="mt-1 block text-muted">{VISIT[t].note}</span></span></Choice>
                  })}
                </div>
              )}
              {step === 4 && doc && <div className="max-w-xl rounded-3xl bg-white p-4 ring-1 ring-line sm:p-7"><Calendar key={doc.id} value={date} onPick={pickDate} level={level} max={maxDate(BOOKING_WINDOW)} /></div>}
              {step === 5 && doc && date && (
                <div className="rounded-3xl bg-white p-5 ring-1 ring-line sm:p-7">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2"><p className="title text-lg">{fmtLong(date)}</p><p className="text-sm font-semibold text-teal-dark">{openCount(s, doc, date)} open</p></div>
                  <SlotGrid slots={slotsFor(s, doc, date)} value={time} onPick={pickTime} loadKey={`${doc.id}${date}`} />
                </div>
              )}
              {step === 6 && (
                <form id="details" noValidate onSubmit={submitDetails} className="grid gap-5 rounded-3xl bg-white p-5 ring-1 ring-line sm:grid-cols-2 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sky-100 px-4 py-3 text-sm sm:col-span-2">
                    <span>This is a demo. Use made-up details.</span>
                    <Button size="sm" variant="light" onClick={() => { setDetails({ name: 'Asha Deshmukh', phone: '9000012345', email: 'asha@example.com', age: '34', reason: 'Annual health check' }); setErrors({}) }}>Fill sample details</Button>
                  </div>
                  <div className="sm:col-span-2"><Field label="Full name" error={errors.name}>{(a) => <input {...a} className="field" autoComplete="off" maxLength={60} value={details.name} onChange={put('name')} />}</Field></div>
                  <Field label="Mobile number" error={errors.phone} hint="You’ll use this to track your booking">{(a) => <input {...a} type="tel" inputMode="tel" autoComplete="off" maxLength={16} className="field" value={details.phone} onChange={put('phone')} />}</Field>
                  <Field label="Email" error={errors.email}>{(a) => <input {...a} type="email" autoComplete="off" maxLength={80} className="field" value={details.email} onChange={put('email')} />}</Field>
                  <Field label="Age" error={errors.age}>{(a) => <input {...a} inputMode="numeric" autoComplete="off" maxLength={3} className="field" value={details.age} onChange={put('age')} />}</Field>
                  <div className="sm:col-span-2"><Field label="Reason for visit" error={errors.reason}>{(a) => <textarea {...a} rows={3} maxLength={300} className="field" value={details.reason} onChange={put('reason')} />}</Field></div>
                </form>
              )}
              {step === 7 && doc && type && date && time && (
                <div className="rounded-3xl bg-white p-5 ring-1 ring-line sm:p-7">
                  <div className="flex items-center gap-4 border-b border-line pb-5"><DoctorPhoto doc={doc} eager className="size-20 rounded-2xl" /><div><p className="title text-xl">{doc.name}</p><p className="text-muted">{doc.specialty}</p></div></div>
                  <dl>
                    {([['Visit', VISIT[type].label, 3], ['Date', fmtLong(date), 4], ['Time', fmtTime(time), 5], ['Patient', `${details.name.trim()}, ${details.age}`, 6], ['Mobile', `+91 ${fmtPhone(cleanPhone(details.phone))}`, 6], ['Email', details.email, 6], ['Reason', details.reason, 6]] as [string, string, number][]).map(([k, v, n]) => (
                      <div key={k} className="grid grid-cols-[5rem_1fr_auto] items-center gap-3 border-b border-line py-2.5"><dt className="text-muted">{k}</dt><dd className="min-w-0 font-semibold break-words">{v}</dd><dd><button onClick={() => setStep(n)} aria-label={`Change ${k.toLowerCase()}`} className="min-h-10 rounded-lg px-2 text-sm font-semibold text-teal-dark underline underline-offset-4 hover:bg-teal-100">Change</button></dd></div>
                    ))}
                  </dl>
                  <p className="mt-5 flex items-baseline justify-between"><span className="text-muted">Consultation fee</span><span className="title text-2xl">{inr(feeFor(doc, type))}</span></p>
                </div>
              )}
              {step === 8 && doc && type && date && time && (
                <div className="rounded-3xl bg-white p-5 ring-1 ring-line sm:p-7">
                  <p className="title text-2xl sm:text-3xl">{fmtDate(date)} at {fmtTime(time)}</p>
                  <p className="mt-1 text-lg text-muted">{VISIT[type].label} with {doc.name}</p>
                  <div className="mt-6 rounded-2xl bg-mist p-5"><p className="flex justify-between font-semibold"><span>{type === 'video' ? 'Pay before the call' : 'Pay at the clinic'}</span><span>{inr(feeFor(doc, type))}</span></p><p className="mt-1 text-sm text-muted">Nothing is charged now. You can cancel any time before your visit from Track booking.</p></div>
                  <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl p-1"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-6 shrink-0 accent-teal" /><span>I understand this is a demo of a fictional clinic and no real appointment will be made.</span></label>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
          <div className="mt-6 hidden items-center justify-between lg:flex">{step > 1 ? <Button variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft className="size-5" />Back</Button> : <span />}{primary}</div>
        </div>

        <aside aria-label="Your visit so far" className="sticky top-28 hidden rounded-[2rem] bg-white p-6 ring-1 ring-line lg:block">
          <h2 className="title text-xl">Your visit</h2>
          {doc ? <DoctorPhoto doc={doc} eager className="mt-4 aspect-[4/3] rounded-2xl" /> : <div className="mt-4 grid aspect-[4/3] place-items-center rounded-2xl bg-sky-100 px-8 text-center text-muted">Your choices will appear here</div>}
          <dl className="mt-3">{chosen.map(([k, v, n]) => <div key={k} className="flex min-h-12 items-center justify-between gap-4 border-b border-line text-[0.95rem]"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v ? <button onClick={() => setStep(n)} aria-label={`Change ${k.toLowerCase()}: ${v}`} className="py-2 text-right hover:text-teal">{v}</button> : <span className="font-normal text-[#74859f]">Not chosen</span>}</dd></div>)}</dl>
          <p className="mt-4 flex items-baseline justify-between"><span className="text-muted">Fee</span><span className="title text-2xl">{doc ? inr(feeFor(doc, type ?? 'clinic')) : '₹0'}</span></p>
        </aside>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/92 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
        <div className="flex items-center justify-between gap-3">
          {step > 1 ? <Button variant="ghost" className="!px-4" onClick={() => setStep(step - 1)}><ArrowLeft className="size-5" />Back</Button> : <span className="text-sm text-muted">Takes about a minute</span>}
          {primary ?? (doc && <span className="min-w-0 truncate text-sm font-semibold">{doc.name}</span>)}
        </div>
      </div>
    </div>
  )
}

const Confirmed = ({ appt, doc, headRef }: { appt: Appointment; doc: Doctor; headRef: React.RefObject<HTMLHeadingElement | null> }) => {
  const [n, setN] = useState(0)
  useEffect(() => { const t = setInterval(() => setN((x) => { if (x >= 8) clearInterval(t); return Math.min(8, x + 1) }), 80); return () => clearInterval(t) }, [])
  const rows: [string, string][] = [['Appointment ID', appt.id], ['Patient', `${appt.patient.name}, ${appt.patient.age}`], ['Visit', VISIT[appt.type].label], ['Fee', inr(appt.fee)], ['Payment', appt.type === 'video' && appt.payment === 'due' ? 'Due before the call' : PAYMENT[appt.payment]]]
  return (
    <div className="-mt-22 bg-[linear-gradient(180deg,#cfe5f8,#f3f8fd_34rem)] pt-32 pb-24">
      <div className="wrap max-w-3xl text-center">
        <div className="relative mx-auto size-36">
          <motion.div aria-hidden initial={{ scale: 0.7, opacity: 0.7 }} animate={{ scale: 2.4, opacity: 0 }} transition={{ delay: 0.75, duration: 1.3, ease: 'easeOut' }} className="absolute inset-0 rounded-full border-8 border-teal-light" />
          <Ring value={n} total={8} className="size-36">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7, type: 'spring', stiffness: 320, damping: 18 }} className="grid size-20 place-items-center rounded-full bg-teal text-white"><Check className="size-10" strokeWidth={3} /></motion.span>
          </Ring>
        </div>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.5 }}>
          <h1 ref={headRef} tabIndex={-1} className="display mt-6 text-4xl outline-none sm:text-6xl">You’re booked in</h1>
          <p className="mt-4 text-lg text-muted">The clinic will confirm shortly. Keep your appointment ID to track or cancel.</p>
          <div className="mt-8 overflow-hidden rounded-[2rem] bg-white text-left shadow-lift">
            <div className="flex flex-wrap items-center gap-5 bg-navy p-6 text-white">
              <DoctorPhoto doc={doc} eager className="size-20 rounded-2xl" />
              <div className="flex-1 max-sm:min-w-[calc(100%-6.25rem)]"><p className="title text-2xl sm:text-3xl">{fmtDate(appt.date)}, {fmtTime(appt.time)}</p><p className="mt-1 text-white/80">{doc.name}, {doc.specialty}</p></div>
              <StatusBadge status={appt.status} />
            </div>
            <dl className="px-6 py-2">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line py-3.5 last:border-0"><dt className="text-muted">{k}</dt><dd className={cx('text-right font-semibold', k === 'Appointment ID' && 'title text-lg select-all')}>{v}</dd></div>)}</dl>
          </div>
          <div className="mt-7 flex flex-wrap justify-center gap-3"><AppointmentActions appt={appt} doc={doc} /><LinkButton variant="ghost" to={`/track?id=${appt.id}`}>Track this booking</LinkButton></div>
        </motion.div>
      </div>
    </div>
  )
}
