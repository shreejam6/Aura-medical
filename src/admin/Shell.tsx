import { motion } from 'framer-motion'
import { CalendarDays, ChartColumn, ExternalLink, LayoutDashboard, ListChecks, LogOut, Stethoscope, Users } from 'lucide-react'
import { Suspense, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Logo, Mark } from '../components/Logo'
import { Button, Field, cx, toast } from '../components/ui'
import { SHARED } from '../lib/remote'
import { signIn, signOut, useStore } from '../lib/store'

const SESSION = 'aura-demo-admin'
const NAV = [
  ['Overview', '/admin', LayoutDashboard],
  ['Appointments', '/admin/appointments', ListChecks],
  ['Calendar', '/admin/calendar', CalendarDays],
  ['Patients', '/admin/patients', Users],
  ['Doctors', '/admin/doctors', Stethoscope],
  ['Analytics', '/admin/analytics', ChartColumn],
] as const

const readSession = () => { try { return sessionStorage.getItem(SESSION) === '1' } catch { return false } }
const writeSession = (on: boolean) => { try { if (on) sessionStorage.setItem(SESSION, '1'); else sessionStorage.removeItem(SESSION) } catch { /* private mode: stay signed in for this view only */ } }

/** With the shared database this is a real sign-in, checked by the server. Without it, it is only a demo gate. */
const Login = ({ onIn }: { onIn: () => void }) => {
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (SHARED) {
      if (!u.trim() || !p) return setErr('Enter your email and password.')
      setBusy(true)
      const failed = await signIn(u.trim(), p)
      setBusy(false)
      if (failed) setErr(failed)
      else onIn()
      return
    }
    if (u.trim().toLowerCase() === 'admin' && p === 'admin123') { writeSession(true); onIn() } else setErr('That username and password don’t match. Use the demo sign-in shown below.')
  }
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Mark light className="absolute -right-40 -bottom-40 size-[44rem] opacity-15" />
        <Link to="/" aria-label="Back to the website"><Logo light /></Link>
        <p className="display relative max-w-md text-5xl">The whole clinic on one screen.</p>
      </div>
      <div className="flex items-center justify-center bg-mist p-5">
        <motion.form initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit} noValidate className="w-full max-w-md rounded-[2rem] bg-white p-7 shadow-lift sm:p-10">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h1 className="title text-3xl">Clinic sign-in</h1>
          <p className="mt-2 text-muted">For staff managing appointments and doctors.</p>
          <div className="mt-7 grid gap-4">
            <Field label={SHARED ? 'Email' : 'Username'}>{(a) => <input {...a} type={SHARED ? 'email' : 'text'} autoComplete={SHARED ? 'username' : 'off'} autoCapitalize="none" className="field" value={u} onChange={(e) => { setU(e.target.value); setErr('') }} />}</Field>
            <Field label="Password" error={err}>{(a) => <input {...a} type="password" autoComplete={SHARED ? 'current-password' : 'off'} className="field" value={p} onChange={(e) => { setP(e.target.value); setErr('') }} />}</Field>
            <Button type="submit" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</Button>
          </div>
          {!SHARED && <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl bg-sky-100 py-3 pr-3 pl-4 text-sm">
            <span>Demo sign-in: <b>admin</b> and <b>admin123</b></span>
            <Button size="sm" variant="light" onClick={() => { setU('admin'); setP('admin123'); setErr('') }}>Fill in</Button>
          </div>}
          <Link to="/" className="mt-6 inline-block text-sm font-semibold underline underline-offset-4 hover:text-teal">Back to the website</Link>
        </motion.form>
      </div>
    </main>
  )
}

export const PageHead = ({ title, note, children }: { title: string; note?: string; children?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div><h1 className="title text-3xl sm:text-4xl">{title}</h1>{note && <p className="mt-1.5 text-muted">{note}</p>}</div>
    {children}
  </div>
)
export const Panel = ({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={cx('min-w-0 rounded-3xl bg-white p-5 ring-1 ring-line sm:p-6', className)}>
    {title && <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="title text-lg">{title}</h2>{action}</div>}
    {children}
  </section>
)
const AdminSkeleton = () => <div role="status" aria-label="Loading"><div className="skeleton mb-6 h-11 w-64 rounded-xl" /><div className="skeleton mb-5 h-28 rounded-3xl" /><div className="grid gap-5 lg:grid-cols-2"><div className="skeleton h-80 rounded-3xl" /><div className="skeleton h-80 rounded-3xl" /></div></div>

export default function AdminShell() {
  const [local, setInside] = useState(readSession)
  const { pathname } = useLocation()
  const s = useStore()
  const inside = SHARED ? !!s.admin : local
  const pending = s.appointments.filter((a) => a.status === 'pending').length

  // Announce bookings made on the public site in another tab.
  const web = s.appointments.filter((a) => a.source === 'website').length
  const seen = useRef(web)
  const wasIn = useRef(inside)
  useEffect(() => {
    if (inside && wasIn.current && web > seen.current) {
      const a = s.appointments.filter((x) => x.source === 'website').at(-1)
      if (a) toast(`New booking from ${a.patient.name}`)
    }
    seen.current = web
    wasIn.current = inside
  }, [web, inside])
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])

  if (!inside) return <Login onIn={() => { setInside(true); toast('Signed in') }} />
  const out = async () => { if (SHARED) await signOut(); else { writeSession(false); setInside(false) } toast('Signed out') }
  return (
    <div className="min-h-dvh bg-mist lg:grid lg:grid-cols-[15.5rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col bg-navy p-4 text-white lg:flex">
        <Link to="/admin" className="rounded-xl px-2 py-3" aria-label="Dashboard overview"><Logo light /></Link>
        <nav aria-label="Dashboard" className="mt-6 grid gap-1">
          {NAV.map(([l, to, I]) => (
            <NavLink key={to} to={to} end={to === '/admin'} className={({ isActive }) => cx('flex min-h-12 items-center gap-3 rounded-2xl px-4 font-medium transition-colors', isActive ? 'bg-white text-navy' : 'text-white/80 hover:bg-white/10 hover:text-white')}>
              <I className="size-5" />{l}{l === 'Appointments' && pending > 0 && <span className="ml-auto rounded-lg bg-teal-light px-2 py-0.5 text-xs font-bold text-deep">{pending}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto grid gap-1 text-sm">
          <p className="mb-2 px-4 text-white/65">{SHARED ? 'Live bookings from your website' : 'Demo data, saved in this browser only'}</p>
          <Link to="/" className="flex min-h-11 items-center gap-3 rounded-2xl px-4 text-white/80 hover:bg-white/10"><ExternalLink className="size-5" />View website</Link>
          <button onClick={out} className="flex min-h-11 items-center gap-3 rounded-2xl px-4 text-white/80 hover:bg-white/10"><LogOut className="size-5" />Sign out</button>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="flex items-center justify-between bg-navy px-4 py-3 text-white lg:hidden">
          <Link to="/admin" aria-label="Dashboard overview"><Logo light /></Link>
          <div className="flex"><Link to="/" aria-label="View website" className="grid size-11 place-items-center rounded-full hover:bg-white/10"><ExternalLink className="size-5" /></Link><button aria-label="Sign out" onClick={out} className="grid size-11 place-items-center rounded-full hover:bg-white/10"><LogOut className="size-5" /></button></div>
        </header>
        <main className="mx-auto max-w-[84rem] p-4 pb-28 sm:p-6 lg:p-9">{s.offline && <p role="alert" className="mb-5 rounded-2xl bg-alert-100 px-4 py-3 font-medium text-alert">Can’t reach the booking database. You’re seeing the last bookings that loaded. Trying again.</p>}<motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}><Suspense fallback={<AdminSkeleton />}><Outlet /></Suspense></motion.div></main>
        <nav aria-label="Dashboard" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
          {NAV.map(([l, to, I]) => <NavLink key={to} to={to} end={to === '/admin'} aria-label={l} className={({ isActive }) => cx('relative flex min-h-15 flex-col items-center justify-center gap-1 text-[0.68rem] font-medium', isActive ? 'text-teal-dark' : 'text-muted')}><I className="size-5" />{l === 'Appointments' ? 'Bookings' : l}</NavLink>)}
        </nav>
      </div>
    </div>
  )
}
