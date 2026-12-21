import { useState, type ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { inr, inrShort } from '../lib/dates'
import { VISIT, type VisitType } from '../lib/types'
import type { Bucket } from './stats'

export const SERIES: Record<VisitType, string> = { clinic: '#1D5FBF', video: '#12A594', followup: '#7A5AC8' }
const TICK = { fill: '#4d5f7d', fontSize: 12 }
const AXIS = { tickLine: false, axisLine: false, tick: TICK }
const HOVER = { fill: '#e3f0fb', opacity: 0.6 }

const Tip = ({ title, rows }: { title: string; rows: [string, string, string?][] }) => (
  <div className="rounded-xl bg-navy px-3.5 py-2.5 text-sm text-white shadow-lift">
    <p className="mb-1 font-semibold">{title}</p>
    {rows.map(([k, v, c]) => <p key={k} className="flex items-center gap-2">{c && <span className="size-2.5 rounded-sm" style={{ background: c }} />}<span className="text-white/75">{k}</span><span className="ml-auto pl-4 font-semibold">{v}</span></p>)}
  </div>
)

/** Round axis steps: 1, 2, 2.5 or 5 times a power of ten. */
const ticks = (max: number) => {
  const raw = Math.max(max * 1.06, 1000) / 4
  const p = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].find((m) => m * p >= raw)! * p
  return [0, 1, 2, 3, 4].map((i) => i * step)
}
const axisInr = (v: number) => (v >= 1e5 ? `₹${v / 1e5}L` : v >= 1e3 ? `₹${v / 1e3}K` : `₹${v}`)

export const RevenueChart = ({ data, height = 260 }: { data: Bucket[]; height?: number }) => (
  <ResponsiveContainer width="100%" height={height}>
    <BarChart data={data} margin={{ top: 22, right: 4, left: 0, bottom: 0 }} accessibilityLayer>
      <CartesianGrid vertical={false} stroke="#e6eef6" />
      <XAxis dataKey="label" {...AXIS} minTickGap={8} />
      <YAxis {...AXIS} width={52} ticks={ticks(Math.max(...data.map((d) => d.revenue)))} domain={[0, ticks(Math.max(...data.map((d) => d.revenue)))[4]]} tickFormatter={axisInr} />
      <Tooltip cursor={HOVER} content={({ active, payload }) => { const d = payload?.[0]?.payload as Bucket | undefined; return active && d ? <Tip title={d.full} rows={[['Revenue', inr(d.revenue)], ['Completed visits', String(d.visits)]]} /> : null }} />
      <Bar dataKey="revenue" maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false}>
        {data.map((d, i) => <Cell key={d.label} fill={i === data.length - 1 ? '#9ccbef' : '#1D5FBF'} />)}
        <LabelList dataKey="revenue" position="top" content={(p) => { const i = p.index ?? -1; const max = data.reduce((m, d, j) => (d.revenue > data[m].revenue ? j : m), 0); return p.value && (i === max || i === data.length - 1) ? <text x={Number(p.x) + Number(p.width) / 2} y={Number(p.y) - 8} textAnchor="middle" fontSize={12} fontWeight={600} fill="#0b1f44">{inrShort(Number(p.value))}</text> : null }} />
      </Bar>
    </BarChart>
  </ResponsiveContainer>
)

export const VisitsChart = ({ data, height = 260 }: { data: Bucket[]; height?: number }) => (
  <>
    <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">{(Object.keys(SERIES) as VisitType[]).map((k) => <li key={k} className="flex items-center gap-2"><span className="size-3 rounded-sm" style={{ background: SERIES[k] }} />{VISIT[k].short}</li>)}</ul>
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 6, right: 4, left: 0, bottom: 0 }} accessibilityLayer>
        <CartesianGrid vertical={false} stroke="#e6eef6" />
        <XAxis dataKey="label" {...AXIS} minTickGap={8} />
        <YAxis {...AXIS} width={34} allowDecimals={false} />
        <Tooltip cursor={HOVER} content={({ active, payload }) => { const d = payload?.[0]?.payload as Bucket | undefined; return active && d ? <Tip title={d.full} rows={[...(Object.keys(SERIES) as VisitType[]).map((k) => [VISIT[k].short, String(d[k]), SERIES[k]] as [string, string, string]), ['Total', String(d.visits)]]} /> : null }} />
        {(Object.keys(SERIES) as VisitType[]).map((k, i) => <Bar key={k} dataKey={k} stackId="v" maxBarSize={24} fill={SERIES[k]} stroke="#fff" strokeWidth={2} radius={i === 2 ? [4, 4, 0, 0] : 0} isAnimationActive={false} />)}
      </BarChart>
    </ResponsiveContainer>
  </>
)

/** Ranked horizontal bars, one hue, value at the tip. */
export const Ranked = ({ rows, format }: { rows: { name: string; value: number; note?: string }[]; format: (n: number) => string }) => {
  const max = Math.max(1, ...rows.map((r) => r.value))
  if (!rows.some((r) => r.value)) return <p className="py-8 text-center text-muted">No completed visits yet.</p>
  return (
    <ul className="grid gap-4">
      {rows.map((r) => (
        <li key={r.name} title={r.note}>
          <div className="mb-1.5 flex justify-between gap-3 text-sm"><span className="font-medium">{r.name}</span><span className="font-semibold">{format(r.value)}</span></div>
          <div className="h-3"><div className="h-full rounded-r bg-[#1D5FBF]" style={{ width: `${Math.max(1, (r.value / max) * 100)}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

/** Any chart can be read as a table. */
export const WithTable = ({ data, children }: { data: Bucket[]; children: ReactNode }) => {
  const [table, setTable] = useState(false)
  return (
    <>
      {table ? (
        <div className="relative max-h-80 overflow-auto"><table className="w-full text-sm"><thead className="sticky top-0 bg-white text-left text-muted"><tr>{['Period', 'Revenue', 'In clinic', 'Video', 'Follow-up'].map((h) => <th key={h} className="py-2 pr-3 font-medium">{h}</th>)}</tr></thead><tbody>{data.map((d) => <tr key={d.full} className="border-t border-line"><td className="py-2 pr-3">{d.full}</td><td className="pr-3 font-semibold">{inr(d.revenue)}</td><td>{d.clinic}</td><td>{d.video}</td><td>{d.followup}</td></tr>)}</tbody></table></div>
      ) : children}
      <button onClick={() => setTable(!table)} className="mt-3 min-h-10 text-sm font-semibold text-teal-dark underline underline-offset-4">{table ? 'Show as chart' : 'Show as table'}</button>
    </>
  )
}
export const Toggle = <T extends string>({ value, options, onChange, label }: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; label: string }) => (
  <div role="group" aria-label={label} className="flex rounded-full bg-sky-100 p-1">{options.map(([k, l]) => <button key={k} aria-pressed={value === k} onClick={() => onChange(k)} className={`min-h-9 rounded-full px-4 text-sm font-semibold transition-colors ${value === k ? 'bg-white shadow-sm' : 'text-muted hover:text-navy'}`}>{l}</button>)}</div>
)
