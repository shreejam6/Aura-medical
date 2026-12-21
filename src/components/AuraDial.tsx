import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import type { Slot } from '../lib/types'
import { fmtTime } from '../lib/dates'

const C = 250
const START = -128
const SWEEP = 256
const at = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)] }
const arc = (a: number, b: number, r: number) => { const [x1, y1] = at(a, r); const [x2, y2] = at(b, r); return `M${x1} ${y1}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x2} ${y2}` }

/** The clinic's signature: one doctor's day as a ring of light. Every segment is a real, bookable slot. */
export const AuraDial = ({ slots, active, onHover, onPick, children, label }: { slots: Slot[]; active?: string | null; onHover?: (t: string | null) => void; onPick: (time: string) => void; children?: ReactNode; label: string }) => {
  const step = SWEEP / Math.max(slots.length, 1)
  return (
    <div className="relative aspect-square w-full">
      <div className="absolute inset-[4%] rounded-full bg-[radial-gradient(circle_at_50%_38%,#ffffff_0%,#d9edfb_42%,#a9d6f3_70%,transparent_71%)]" />
      <svg viewBox="0 0 500 500" className="absolute inset-0 size-full overflow-visible" role="group" aria-label={label}>
        <g className="origin-center animate-[turn_140s_linear_infinite]" stroke="#0b1f44" strokeOpacity="0.28" aria-hidden>
          {Array.from({ length: 96 }, (_, i) => { const [x1, y1] = at(i * 3.75, 247); const [x2, y2] = at(i * 3.75, i % 8 ? 243 : 238); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} /> })}
        </g>
        {slots.map((s, i) => {
          const a = START + i * step + 1.6
          const b = START + (i + 1) * step - 1.6
          const open = s.state === 'open'
          const on = active === s.time
          return (
            <motion.g key={s.time} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 + i * 0.045, duration: 0.4 }}
              {...(open
                ? { role: 'button', tabIndex: 0, 'aria-label': `Book ${fmtTime(s.time)}`, onClick: () => onPick(s.time), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(s.time) } }, onMouseEnter: () => onHover?.(s.time), onMouseLeave: () => onHover?.(null), onFocus: () => onHover?.(s.time), onBlur: () => onHover?.(null), className: 'cursor-pointer outline-none' }
                : { 'aria-hidden': true })}>
              <path d={arc(a, b, 219)} fill="none" stroke="transparent" strokeWidth="44" />
              <path d={arc(a, b, 219)} fill="none" strokeWidth={on ? 24 : 15} stroke={open ? (on ? '#0b1f44' : '#0b8f86') : '#ffffff'} strokeOpacity={open ? 1 : 0.85} className="transition-all duration-200" />
            </motion.g>
          )
        })}
      </svg>
      {children}
    </div>
  )
}

/** Same geometry as the dial, used for booking progress and the confirmation moment. */
export const Ring = ({ value, total, children, className }: { value: number; total: number; children?: ReactNode; className?: string }) => (
  <div className={`relative grid place-items-center ${className}`}>
    <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
      {Array.from({ length: total }, (_, i) => {
        const w = 360 / total
        const p = (deg: number) => { const a = ((deg - 90) * Math.PI) / 180; return `${50 + 43 * Math.cos(a)} ${50 + 43 * Math.sin(a)}` }
        return <path key={i} d={`M${p(i * w + 5)}A43 43 0 0 1 ${p((i + 1) * w - 5)}`} fill="none" strokeWidth="7" strokeLinecap="round" className="transition-colors duration-500" stroke={i < value ? '#0b8f86' : '#d3e3f1'} />
      })}
    </svg>
    {children}
  </div>
)
