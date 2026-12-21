import { AnimatePresence, motion } from 'framer-motion'
import { Search, X } from 'lucide-react'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DoctorCard } from '../components/DoctorCard'
import { Head } from '../components/home/Head'
import { Button, Empty, cx } from '../components/ui'
import { addDays, today } from '../lib/dates'
import { BOOKING_WINDOW, nextOpen, openCount, useStore } from '../lib/store'

const WHEN = [['any', 'Any day'], ['today', 'Today'], ['tomorrow', 'Tomorrow'], ['week', 'Next 7 days']] as const

export default function Doctors() {
  const s = useStore()
  const [q, setQ] = useSearchParams()
  const text = q.get('q') ?? ''
  const spec = q.get('specialty') ?? ''
  const when = q.get('when') ?? 'any'
  const put = (k: string, v: string) => setQ((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); return n }, { replace: true, preventScrollReset: true })
  const active = s.doctors.filter((d) => d.active)
  const specs = [...new Set(active.map((d) => d.specialty))]

  const list = useMemo(() => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean)
    const t = today()
    const days = when === 'today' ? [t] : when === 'tomorrow' ? [addDays(t, 1)] : /^\d{4}-\d\d-\d\d$/.test(when) ? [when] : when === 'week' ? Array.from({ length: 7 }, (_, i) => addDays(t, i)) : null
    const key = (d: (typeof active)[0]) => { const n = nextOpen(s, d); return n ? n.date + n.time : '9' }
    return active
      .filter((d) => !spec || d.specialty === spec)
      .filter((d) => { const hay = [d.name, d.specialty, d.qualifications, ...d.focus, ...d.languages].join(' ').toLowerCase(); return words.every((w) => hay.includes(w)) })
      .filter((d) => !days || days.some((x) => openCount(s, d, x)))
      .sort((a, b) => key(a).localeCompare(key(b)))
  }, [s, text, spec, when])

  const chip = (on: boolean) => cx('min-h-11 rounded-full px-4 text-sm font-semibold transition-colors', on ? 'bg-navy text-white' : 'bg-white ring-1 ring-[#b4c8db] ring-inset hover:bg-sky-100')
  const filtered = text || spec || when !== 'any'
  return (
    <>
      <section className="-mt-22 bg-[linear-gradient(180deg,#cfe5f8,#fff)] pt-34 pb-10 md:pt-40">
        <div className="wrap">
          <Head as="h1" title="Find your doctor">Search by name, concern or language. Doctors who can see you soonest come first.</Head>
          <div className="glass mt-9 grid gap-5 rounded-[1.75rem] p-4 sm:p-6">
            <div className="relative">
              <label htmlFor="q" className="sr-only">Search doctors</label>
              <Search className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted" />
              <input id="q" type="search" value={text} onChange={(e) => put('q', e.target.value)} placeholder="Try “Priya”, “knee” or “Marathi”" className="field h-14 rounded-full pr-14 pl-13 text-lg [&::-webkit-search-cancel-button]:hidden" />
              {text && <button aria-label="Clear search" onClick={() => put('q', '')} className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-full hover:bg-sky-100"><X className="size-5" /></button>}
            </div>
            <div className="grid gap-5 lg:grid-cols-[auto_1fr] lg:gap-10">
              <div role="group" aria-label="Specialty">
                <p className="mb-2 text-sm font-semibold">Specialty</p>
                <div className="flex flex-wrap gap-2"><button aria-pressed={!spec} onClick={() => put('specialty', '')} className={chip(!spec)}>All</button>{specs.map((x) => <button key={x} aria-pressed={spec === x} onClick={() => put('specialty', x)} className={chip(spec === x)}>{x}</button>)}</div>
              </div>
              <div role="group" aria-label="Availability">
                <p className="mb-2 text-sm font-semibold">Has open slots</p>
                <div className="flex flex-wrap gap-2">
                  {WHEN.map(([k, l]) => <button key={k} aria-pressed={when === k} onClick={() => put('when', k === 'any' ? '' : k)} className={chip(when === k)}>{l}</button>)}
                  <input type="date" aria-label="On a specific date" min={today()} max={addDays(today(), BOOKING_WINDOW)} value={/^\d{4}/.test(when) ? when : ''} onChange={(e) => put('when', e.target.value)} className={cx(chip(/^\d{4}/.test(when)), 'min-w-36', /^\d{4}/.test(when) && '[color-scheme:dark]')} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="wrap pb-24">
        <p className="mb-6 text-muted" aria-live="polite">{list.length} {list.length === 1 ? 'doctor' : 'doctors'}{filtered ? (list.length === 1 ? ' matches your search' : ' match your search') : ' taking bookings'}</p>
        {list.length ? (
          <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {list.map((d) => <motion.div layout key={d.id} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.25 }}><DoctorCard doc={d} /></motion.div>)}
            </AnimatePresence>
          </div>
        ) : <Empty title="No doctors match"><p>Try a different day, or clear the filters to see everyone.</p><Button className="mt-5" onClick={() => setQ({}, { replace: true })}>Clear filters</Button></Empty>}
      </section>
    </>
  )
}
