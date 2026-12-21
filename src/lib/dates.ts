const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const today = () => iso(new Date())
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d) }
export const weekday = (s: string) => parse(s).getDay()
export const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export const fmtTime = (t: string) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}` }
export const fmtDate = (s: string) => { const d = parse(s); return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}` }
export const fmtLong = (s: string) => { const d = parse(s); return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` }
export const relDay = (s: string) => (s === today() ? 'Today' : s === addDays(today(), 1) ? 'Tomorrow' : fmtDate(s))
export const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`
export const inrShort = (n: number) => (n >= 1e5 ? `₹${(n / 1e5).toFixed(n >= 1e6 ? 1 : 2)}L` : n >= 1e4 ? `₹${Math.round(n / 1e3)}K` : inr(n))
export const fmtPhone = (p: string) => (p.length === 10 ? `${p.slice(0, 5)} ${p.slice(5)}` : p)

export const daysLabel = (days: number[]) => {
  const order = [1, 2, 3, 4, 5, 6, 0].filter((d) => days.includes(d))
  const runs: number[][] = []
  for (const d of order) {
    const last = runs.at(-1)
    if (last && (last.at(-1)! + 1) % 7 === d) last.push(d)
    else runs.push([d])
  }
  return runs.map((r) => (r.length > 2 ? `${DAYS[r[0]]} to ${DAYS[r.at(-1)!]}` : r.map((d) => DAYS[d]).join(', '))).join(', ')
}
