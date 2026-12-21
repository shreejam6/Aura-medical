import { useEffect, useState } from 'react'
import { fmtTime } from '../lib/dates'
import type { Slot } from '../lib/types'
import { cx } from './ui'

/** Open and booked slots grouped by part of day, with a brief skeleton whenever the day changes. */
export const SlotGrid = ({ slots, value, onPick, loadKey }: { slots: Slot[]; value: string | null; onPick: (t: string) => void; loadKey: string }) => {
  const [ready, setReady] = useState('')
  useEffect(() => { const t = setTimeout(() => setReady(loadKey), 320); return () => clearTimeout(t) }, [loadKey])
  if (ready !== loadKey) return <div role="status" aria-label="Checking open times" className="grid grid-cols-3 gap-2 sm:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>
  const groups = [['Morning', '00:00', '12:00'], ['Afternoon', '12:00', '17:00'], ['Evening', '17:00', '24:00']] as const
  return (
    <div className="grid gap-5">
      {groups.map(([name, from, to]) => {
        const list = slots.filter((s) => s.time >= from && s.time < to)
        if (!list.length) return null
        return (
          <div key={name} role="group" aria-label={name}>
            <p className="mb-2 text-sm font-semibold text-muted">{name}</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {list.map((s) => (
                <button key={s.time} disabled={s.state !== 'open'} aria-pressed={value === s.time} onClick={() => onPick(s.time)}
                  className={cx('flex min-h-13 flex-col items-center justify-center rounded-xl text-[0.95rem] leading-tight font-semibold transition-colors',
                    value === s.time ? 'bg-navy text-white' : s.state === 'open' ? 'bg-white ring-1 ring-teal/45 ring-inset hover:bg-teal-100' : 'bg-mist text-[#74859f]')}>
                  <span className={cx(s.state !== 'open' && 'line-through')}>{fmtTime(s.time)}</span>
                  {s.state !== 'open' && <span className="text-xs font-medium">{s.state === 'booked' ? 'Booked' : 'Passed'}</span>}
                </button>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
