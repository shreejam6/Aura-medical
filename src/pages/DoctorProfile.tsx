import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { SlotGrid } from '../components/SlotGrid'
import { DoctorPhoto, Empty, LinkButton, cx } from '../components/ui'
import { DAYS, addDays, daysLabel, fmtDate, fmtTime, inr, parse, relDay, today } from '../lib/dates'
import { feeFor, nextOpen, openCount, slotsFor, useStore } from '../lib/store'

export default function DoctorProfile() {
  const { id } = useParams()
  const s = useStore()
  const nav = useNavigate()
  const doc = s.doctors.find((d) => d.id === id && d.active)
  const next = doc && nextOpen(s, doc)
  const [picked, setPicked] = useState<string | null>(null)
  if (!doc) return <div className="wrap py-20"><Empty title="This doctor isn’t listed"><p>They may have stopped taking bookings.</p><LinkButton className="mt-5" to="/doctors">See all doctors</LinkButton></Empty></div>

  const day = picked ?? next?.date ?? today()
  const days = Array.from({ length: 14 }, (_, i) => addDays(today(), i))
  const facts: [string, string][] = [
    ['Experience', `${doc.experience} years`],
    ['Consultation', inr(doc.fee)],
    ['Follow-up', inr(feeFor(doc, 'followup'))],
    ['Sees patients', daysLabel(doc.days)],
    ['Speaks', doc.languages.join(', ')],
  ]
  return (
    <>
      <section className="-mt-22 overflow-hidden bg-[linear-gradient(180deg,#cfe5f8,#eef6fc)] pt-32 md:pt-36">
        <div className="wrap grid items-end gap-8 lg:grid-cols-[1fr_1.25fr] lg:gap-14">
          <div className="relative order-2 mx-auto w-full max-w-sm lg:order-1 lg:max-w-none">
            {doc.cutout ? (
              <>
                <div aria-hidden className="absolute inset-x-[6%] top-[4%] aspect-square rounded-full border-[14px] border-white/70 bg-white/35" />
                <img src={doc.cutout} alt={`Portrait of ${doc.name}`} width={960} height={1196} className="relative mx-auto h-auto w-[88%] [mask-image:linear-gradient(90deg,transparent,#000_7%,#000_93%,transparent)]" />
              </>
            ) : <DoctorPhoto doc={doc} eager className="aspect-[4/5] rounded-t-[2rem]" />}
          </div>
          <div className="order-1 lg:order-2 lg:pb-14">
            <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted"><Link to="/doctors" className="font-semibold text-navy underline underline-offset-4 hover:text-teal">Doctors</Link> / {doc.name}</nav>
            <h1 className="display text-[2.6rem] sm:text-6xl">{doc.name}</h1>
            <p className="mt-4 text-xl font-medium">{doc.specialty}</p>
            <p className="mt-1 text-muted">{doc.qualifications}</p>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#3b4f70]">{doc.bio}</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <LinkButton size="lg" to={`/book?doctor=${doc.id}`}>Book appointment</LinkButton>
              {next && <p className="font-semibold text-teal-dark">Next open: {relDay(next.date)}, {fmtTime(next.time)}</p>}
            </div>
          </div>
        </div>
      </section>
      <section className="wrap grid gap-12 py-16 md:py-24 lg:grid-cols-[1fr_1.25fr] lg:gap-14">
        <div>
          <dl className="border-t border-line">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-6 border-b border-line py-4"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}</dl>
          <h2 className="title mt-10 text-2xl">Areas of focus</h2>
          <ul className="mt-4 flex flex-wrap gap-2">{doc.focus.map((f) => <li key={f} className="rounded-lg bg-sky-100 px-3 py-2 font-medium">{f}</li>)}</ul>
        </div>
        <div className="min-w-0 rounded-[2rem] bg-mist p-5 sm:p-8">
          <h2 className="title text-2xl">Open and booked times</h2>
          <p className="mt-1 text-muted">Choose a time to start booking.</p>
          <div className="no-bar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 py-1 sm:-mx-8 sm:px-8" role="group" aria-label="Day">
            {days.map((d) => {
              const n = openCount(s, doc, d)
              return (
                <button key={d} disabled={!n} aria-pressed={d === day} aria-label={`${fmtDate(d)}, ${n} open`} onClick={() => setPicked(d)} className={cx('min-w-[4.6rem] rounded-2xl py-3 text-center transition-colors disabled:opacity-40', d === day ? 'bg-navy text-white' : 'bg-white ring-1 ring-line ring-inset hover:bg-sky-100')}>
                  <span className="block text-sm opacity-75">{d === today() ? 'Today' : DAYS[parse(d).getDay()]}</span><span className="title block text-xl">{parse(d).getDate()}</span>
                </button>
              )
            })}
          </div>
          <div className="mt-6">
            {next ? <SlotGrid slots={slotsFor(s, doc, day)} value={null} loadKey={`${doc.id}${day}`} onPick={(t) => nav(`/book?doctor=${doc.id}&date=${day}&time=${t}`)} /> : <p>No open slots right now. Please choose another doctor.</p>}
          </div>
        </div>
      </section>
    </>
  )
}
