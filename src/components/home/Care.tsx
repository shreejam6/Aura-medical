import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ALL_SLOTS, SPECIALTIES } from '../../data/doctors'
import { DAYS, addDays, fmtDate, fmtTime, inr, parse, today } from '../../lib/dates'
import { openCount, slotsFor, useStore } from '../../lib/store'
import { NextOpen } from '../DoctorCard'
import { DoctorPhoto, LinkButton, cx } from '../ui'
import { Head } from './Head'

export const Specialties = () => {
  const s = useStore()
  const [on, setOn] = useState(0)
  const cur = SPECIALTIES[on]
  const doc = s.doctors.find((d) => d.active && d.specialty === cur.name)
  return (
    <section id="specialties" className="wrap py-20 md:py-28">
      <Head title="Start with what’s bothering you">Four specialties under one roof, sharing one set of notes about you.</Head>
      <div className="mt-12 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="grid content-start">
          {SPECIALTIES.map((x, i) => (
            <div key={x.name} className="border-b border-line">
              <button aria-expanded={on === i} onClick={() => setOn(i)} className="group flex w-full items-center justify-between gap-4 py-5 text-left">
                <span>
                  <span className={cx('title block text-2xl transition-colors sm:text-[2rem]', on === i ? 'text-navy' : 'text-[#6d7f9b] group-hover:text-navy')}>{x.plain}</span>
                  <span className="mt-1 block text-muted">{x.name}</span>
                </span>
                <span className={cx('size-4 shrink-0 rounded-full border-4 transition-colors', on === i ? 'border-teal' : 'border-line group-hover:border-sky-300')} />
              </button>
              <AnimatePresence initial={false}>
                {on === i && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden">
                    <p className="max-w-lg pb-6 text-lg leading-relaxed text-muted">{x.summary}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
        <motion.div key={cur.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} className="flex flex-col rounded-[2rem] bg-[linear-gradient(160deg,#e3f0fb,#d5f3ef)] p-6 sm:p-8">
          <h3 className="title text-xl">People often come in for</h3>
          <ul className="mt-4 mb-8 grid gap-x-6 sm:grid-cols-2">{cur.treats.map((t) => <li key={t} className="border-b border-navy/10 py-4 text-lg font-medium">{t}</li>)}</ul>
          {doc ? (
            <div className="glass mt-auto flex flex-wrap items-center gap-4 rounded-3xl p-4">
              <DoctorPhoto doc={doc} className="size-20 rounded-2xl" />
              <div className="min-w-40 flex-1">
                <p className="font-semibold">{doc.name}</p>
                <p className="mb-1 text-sm text-muted">{doc.experience} years, {inr(doc.fee)}</p>
                <NextOpen doc={doc} />
              </div>
              <LinkButton size="sm" to={`/book?doctor=${doc.id}`}>Book</LinkButton>
            </div>
          ) : <p className="text-muted">No doctor is taking bookings in this specialty right now.</p>}
        </motion.div>
      </div>
    </section>
  )
}

const LEGEND = [['bg-teal-light', 'Open, choose to book'], ['bg-white/28', 'Booked'], ['bg-white/10', 'Time passed']]

export const Board = () => {
  const s = useStore()
  const docs = s.doctors.filter((d) => d.active)
  const days = Array.from({ length: 7 }, (_, i) => addDays(today(), i))
  const [day, setDay] = useState(() => days.find((d) => docs.some((x) => openCount(s, x, d))) ?? days[0])
  const rows = docs.map((d) => ({ d, map: new Map(slotsFor(s, d, day).map((x) => [x.time, x.state])) }))
  const times = ALL_SLOTS.filter((t) => rows.some((r) => r.map.has(t)))
  const box = useRef<HTMLDivElement>(null)
  // On narrow screens, start at the first bookable time instead of a morning that has passed.
  useEffect(() => {
    const el = box.current
    const first = [...(el?.querySelectorAll<HTMLElement>('td a') ?? [])].reduce((m, a) => Math.min(m, a.parentElement!.offsetLeft), Infinity)
    const names = el?.querySelector<HTMLElement>('tbody th')?.offsetWidth ?? 0
    if (el && first < Infinity) el.scrollLeft = first - names - 28
  }, [day])
  return (
    <section id="availability" className="bg-navy py-20 text-white md:py-28">
      <div className="wrap">
        <Head light title="See every open slot">The whole clinic’s schedule, updated the moment someone books. Choose a time to reserve it.</Head>
        <div className="no-bar -mx-5 mt-10 flex gap-2 overflow-x-auto px-5 py-1" role="group" aria-label="Day">
          {days.map((d) => {
            const n = docs.reduce((m, x) => m + openCount(s, x, d), 0)
            return (
              <button key={d} aria-pressed={d === day} disabled={!n} onClick={() => setDay(d)} className={cx('min-w-[6.4rem] rounded-2xl px-4 py-3 text-left transition-colors disabled:opacity-45', d === day ? 'bg-white text-navy' : 'bg-white/8 hover:bg-white/16')}>
                <span className="block text-sm opacity-75">{d === today() ? 'Today' : DAYS[parse(d).getDay()]}</span>
                <span className="title block text-xl">{fmtDate(d).split(', ')[1]}</span>
                <span className="block text-sm opacity-75">{n ? `${n} open` : parse(d).getDay() ? 'Full' : 'Closed'}</span>
              </button>
            )
          })}
        </div>
        {times.length ? (
          <div ref={box} className="relative mt-6 overflow-x-auto rounded-3xl bg-[#182b50] p-4 ring-1 ring-white/12 sm:p-6" tabIndex={0} role="region" aria-label="Schedule, scroll sideways for more times">
            <table className="w-full border-separate border-spacing-1">
              <caption className="sr-only">Open and booked slots, {fmtDate(day)}</caption>
              <thead>
                <tr>
                  <td className="sticky left-0 z-10 bg-[#182b50] shadow-[-28px_0_0_#182b50]" />
                  {times.map((t) => <th key={t} scope="col" className="min-w-9 pb-2 text-left text-xs font-medium whitespace-nowrap text-white/70">{t.endsWith('00') ? fmtTime(t).replace(':00', '') : <span className="sr-only">{fmtTime(t)}</span>}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ d, map }) => (
                  <tr key={d.id}>
                    <th scope="row" className="sticky left-0 z-10 bg-[#182b50] shadow-[-28px_0_0_#182b50] py-1 pr-4 text-left font-normal">
                      <span className="block text-sm font-semibold whitespace-nowrap">{d.name}</span>
                      <span className="block text-xs whitespace-nowrap text-white/70">{d.specialty}</span>
                    </th>
                    {times.map((t) => {
                      const st = map.get(t)
                      const box = 'block min-h-11 w-full rounded-lg'
                      return (
                        <td key={t} className="p-0">
                          {st === 'open' ? <Link to={`/book?doctor=${d.id}&date=${day}&time=${t}`} aria-label={`Book ${d.name} at ${fmtTime(t)}`} title={`${fmtTime(t)}, open`} className={cx(box, 'bg-teal-light transition-colors hover:bg-white')} />
                            : st ? <span title={`${fmtTime(t)}, ${st === 'booked' ? 'booked' : 'passed'}`} className={cx(box, st === 'booked' ? 'bg-white/28' : 'bg-white/10')}><span className="sr-only">{st}</span></span>
                              : <span className="grid min-h-11 place-items-center"><span className="size-1 rounded-full bg-white/20" /></span>}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="mt-6 rounded-3xl bg-white/6 p-8">The clinic is closed or fully booked this day.</p>}
        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
          {LEGEND.map(([c, l]) => <li key={l} className="flex items-center gap-2"><span className={cx('size-4 rounded', c)} />{l}</li>)}
        </ul>
      </div>
    </section>
  )
}
