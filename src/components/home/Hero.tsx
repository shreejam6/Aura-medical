import { AnimatePresence, animate, motion, useInView, useReducedMotion } from 'framer-motion'
import { CalendarCheck } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { addDays, fmtDate, fmtTime, relDay, today } from '../../lib/dates'
import { nextOpen, openCount, slotsFor, useStore } from '../../lib/store'
import { AuraDial } from '../AuraDial'
import { DoctorPhoto, LinkButton, cx } from '../ui'

const Counter = ({ to, suffix = '' }: { to: number; suffix?: string }) => {
  const ref = useRef<HTMLSpanElement>(null)
  const seen = useInView(ref, { once: true })
  const still = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!seen || !el || still) return
    const c = animate(0, to, { duration: 1.4, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { el.textContent = Math.round(v) + suffix } })
    return () => { c.stop(); el.textContent = to + suffix }
  }, [seen, to, suffix, still])
  return <span ref={ref}>{to + suffix}</span>
}

export const Hero = () => {
  const s = useStore()
  const nav = useNavigate()
  const docs = s.doctors.filter((d) => d.active)
  const featured = docs.filter((d) => d.cutout)
  const [id, setId] = useState(featured[0]?.id)
  const [hover, setHover] = useState<string | null>(null)
  const doc = featured.find((d) => d.id === id) ?? featured[0]
  const next = doc && nextOpen(s, doc)
  const date = next?.date ?? today()
  const slots = doc ? slotsFor(s, doc, date) : []
  const time = hover ?? next?.time
  const dayWords = date === today() ? 'today' : date === addDays(today(), 1) ? 'tomorrow' : `on ${fmtDate(date)}`
  const week = useMemo(
    () => s.doctors.reduce((n, d) => n + Array.from({ length: 7 }, (_, i) => openCount(s, d, addDays(today(), i))).reduce((a, b) => a + b, 0), 0),
    [s],
  )
  const stats: [number, string, string][] = [
    [week, '', 'open slots in the next 7 days'],
    [docs.reduce((n, d) => n + d.experience, 0), '', 'years of combined experience'],
    [new Set(docs.flatMap((d) => d.languages)).size, '', 'languages spoken'],
    [12, ' min', 'average wait, sample figure'],
  ]
  return (
    <section className="relative -mt-22 overflow-hidden bg-[linear-gradient(180deg,#cfe5f8_0%,#eaf4fc_55%,#fff_100%)] pt-28">
      <div aria-hidden className="absolute -top-40 -right-40 size-[52rem] animate-[drift_18s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgb(255_255_255/0.95),rgb(255_255_255/0)_62%)]" />
      <div aria-hidden className="absolute top-1/3 -left-60 size-[40rem] animate-[drift_24s_ease-in-out_infinite_reverse] rounded-full bg-[radial-gradient(circle,rgb(44_196_181/0.22),rgb(44_196_181/0)_65%)]" />
      <div className="wrap relative grid items-center gap-x-8 gap-y-10 pb-12 lg:grid-cols-[1.02fr_1fr] lg:pb-16">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} className="pt-4 lg:pt-0">
          <h1 className="display text-[clamp(2.9rem,7.2vw,5.6rem)]">Your Health Deserves Better.</h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-[#3b4f70] sm:text-xl">Specialists in Koregaon Park who know your history, run on time and can be booked in a minute.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <LinkButton size="lg" to="/book"><CalendarCheck className="size-5" />Book an Appointment</LinkButton>
            <LinkButton size="lg" variant="outline" to="/doctors">Explore Our Doctors</LinkButton>
          </div>
        </motion.div>
        {doc && (
          <div className="mx-auto w-full max-w-[36rem]">
            <AuraDial key={doc.id} slots={slots} active={time} onHover={setHover} onPick={(t) => nav(`/book?doctor=${doc.id}&date=${date}&time=${t}`)} label={`${doc.name}, open times ${dayWords}`}>
              <div className="pointer-events-none absolute inset-[9.5%] overflow-hidden rounded-full">
                <motion.img src={doc.cutout} alt={doc.name} width={960} height={1196} fetchPriority="high" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45 }} className="absolute inset-x-[4%] -bottom-[12%] h-auto w-[92%] max-w-none" />
              </div>
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5, duration: 0.5 }} className="glass absolute top-[3%] -left-1 rounded-2xl px-4 py-3 sm:-left-6">
                <p className="title text-xl sm:text-2xl">{slots.filter((x) => x.state === 'open').length} of {slots.length}</p>
                <p className="text-sm text-muted">slots open {dayWords}</p>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.5 }} className="glass absolute inset-x-[3%] bottom-[-3%] flex items-center justify-between gap-3 rounded-3xl p-3 pl-5 sm:inset-x-[8%]">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{doc.name}</p>
                  <p className="text-sm text-muted">{doc.specialty}</p>
                  <p className="mt-0.5 text-sm font-semibold text-teal-dark">{time ? `${relDay(date)}, ${fmtTime(time)}` : 'No open slots'}</p>
                </div>
                {time && <LinkButton to={`/book?doctor=${doc.id}&date=${date}&time=${time}`} size="sm" variant="teal" className="!gap-1">Book<span className="max-sm:hidden">this slot</span></LinkButton>}
              </motion.div>
            </AuraDial>
            <div className="mt-10 flex items-center justify-center gap-3" role="group" aria-label="Show another doctor">
              <AnimatePresence initial={false}>
                {featured.map((d) => (
                  <button key={d.id} aria-label={`Show ${d.name}, ${d.specialty}`} aria-pressed={d.id === doc.id} onClick={() => { setId(d.id); setHover(null) }}
                    className={cx('size-13 overflow-hidden rounded-full ring-offset-2 ring-offset-[#eaf4fc] transition-all', d.id === doc.id ? 'ring-3 ring-navy' : 'opacity-70 hover:opacity-100')}>
                    <DoctorPhoto doc={d} eager className="size-full" />
                  </button>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
      <dl className="wrap relative grid grid-cols-2 gap-x-6 gap-y-8 pb-16 lg:grid-cols-4">
        {stats.map(([n, suffix, l]) => (
          <div key={l} className="flex flex-col-reverse justify-end border-l-2 border-teal/40 pl-4">
            <dt className="mt-1 text-sm text-muted">{l}</dt>
            <dd className="title text-3xl sm:text-4xl"><Counter to={n} suffix={suffix} /></dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
