import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { DAYS, MONTHS, addDays, fmtLong, iso, parse, today } from '../lib/dates'
import { cx } from './ui'

/** Month grid. `level` returns 0..1 openness for a date, or null when it can't be booked. */
export const Calendar = ({ value, onPick, level, max }: { value: string | null; onPick: (d: string) => void; level: (d: string) => number | null; max: string }) => {
  const [month, setMonth] = useState(() => (value ?? today()).slice(0, 7))
  const [y, m] = month.split('-').map(Number)
  const first = new Date(y, m - 1, 1)
  const lead = (first.getDay() + 6) % 7
  const count = new Date(y, m, 0).getDate()
  const shift = (n: number) => setMonth(iso(new Date(y, m - 1 + n, 1)).slice(0, 7))
  const nav = 'grid size-11 place-items-center rounded-full ring-1 ring-line hover:bg-sky-100 disabled:opacity-30 disabled:pointer-events-none'
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <button aria-label="Previous month" className={nav} disabled={month <= today().slice(0, 7)} onClick={() => shift(-1)}><ChevronLeft className="size-5" /></button>
        <p className="title text-lg" aria-live="polite">{MONTHS[m - 1]} {y}</p>
        <button aria-label="Next month" className={nav} disabled={month >= max.slice(0, 7)} onClick={() => shift(1)}><ChevronRight className="size-5" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center sm:gap-1.5">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => <span key={d} className="pb-1 text-xs font-semibold text-muted">{DAYS[d]}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`l${i}`} />)}
        {Array.from({ length: count }, (_, i) => {
          const d = `${month}-${String(i + 1).padStart(2, '0')}`
          const l = d > max || d < today() ? null : level(d)
          const on = d === value
          const ok = l !== null && l > 0
          return (
            <button key={d} disabled={!ok} aria-pressed={on} aria-label={`${fmtLong(d)}${l === null ? ', not available' : l === 0 ? ', fully booked' : ''}`} onClick={() => onPick(d)}
              className={cx('relative flex aspect-square max-h-14 w-full flex-col items-center justify-center rounded-xl text-[0.95rem] font-semibold transition-colors',
                on ? 'bg-navy text-white' : ok ? 'bg-mist hover:bg-sky-200' : 'text-[#8b9bb3]', l === 0 && 'line-through')}>
              {parse(d).getDate()}
              {ok && <span className={cx('mt-0.5 h-1 rounded-full', on ? 'bg-teal-light' : 'bg-teal')} style={{ width: `${6 + l * 16}px` }} />}
              {d === today() && !on && <span className="absolute inset-0 rounded-xl ring-2 ring-navy/30 ring-inset" />}
            </button>
          )
        })}
      </div>
      <p className="mt-4 flex items-center gap-2 text-sm text-muted"><span className="h-1 w-5 rounded-full bg-teal" />A longer line means more open slots. Bookings open until {MONTHS[parse(max).getMonth()].slice(0, 3)} {parse(max).getDate()}.</p>
    </div>
  )
}
export const maxDate = (days: number) => addDays(today(), days)
