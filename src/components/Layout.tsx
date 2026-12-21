import { AnimatePresence, motion } from 'framer-motion'
import { Menu, Phone, X } from 'lucide-react'
import { Suspense, useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { CLINIC } from '../data/content'
import { isEmail, subscribe } from '../lib/store'
import { Chatbot } from './Chatbot'
import { Logo, Mark } from './Logo'
import { Button, LinkButton, PageSkeleton, cx, toast } from './ui'

const NAV = [['Doctors', '/doctors'], ['Specialties', '/#specialties'], ['About', '/#about'], ['Insights', '/insights'], ['Contact', '/#contact'], ['Track booking', '/track']] as const

const Header = () => {
  const [open, setOpen] = useState(false)
  const [stuck, setStuck] = useState(false)
  const loc = useLocation()
  useEffect(() => setOpen(false), [loc])
  useEffect(() => {
    const f = () => setStuck(window.scrollY > 40)
    f()
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  useEffect(() => {
    if (!open) return
    const f = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [open])
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 md:px-6">
      <div className={cx('mx-auto max-w-7xl rounded-[1.75rem] border transition-shadow duration-300', stuck || open ? 'glass !bg-white/90' : 'border-transparent')}>
        <div className="flex items-center justify-between gap-4 py-2 pr-2 pl-4 md:pl-5">
          <Link to="/" aria-label="Aura Medical & Wellness, home" className="rounded-xl"><Logo /></Link>
          <nav aria-label="Main" className="hidden items-center lg:flex">
            {NAV.map(([label, to]) => to.includes('#')
              ? <Link key={to} to={to} className="rounded-full px-3.5 py-2.5 text-[0.95rem] font-medium hover:text-teal">{label}</Link>
              : <NavLink key={to} to={to} className={({ isActive }) => cx('rounded-full px-3.5 py-2.5 text-[0.95rem] font-medium hover:text-teal', isActive && 'text-teal')}>{label}</NavLink>)}
          </nav>
          <div className="flex items-center gap-1.5">
            <LinkButton to="/book" size="sm" className="!gap-1">Book<span className="max-sm:hidden">an appointment</span></LinkButton>
            <button aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)} className="grid size-11 place-items-center rounded-full hover:bg-sky-100 lg:hidden">{open ? <X /> : <Menu />}</button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav aria-label="Mobile" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden lg:hidden">
              <div className="grid gap-1 px-3 pt-1 pb-4">
                {NAV.map(([label, to]) => <Link key={to} to={to} className="title rounded-2xl px-3 py-3 text-xl hover:bg-sky-100">{label}</Link>)}
                <Link to="/#emergency" className="mt-1 flex items-center gap-2 rounded-2xl px-3 py-3 font-semibold text-alert hover:bg-alert-100"><Phone className="size-5" />Emergency help</Link>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}

const Newsletter = () => {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isEmail(email)) return setError('Enter an email address like name@example.com')
    setError('')
    let r
    try { r = await subscribe(email) } catch (x) { return toast((x as Error).message, 'bad') }
    toast(r === 'added' ? 'Subscribed. This is a demo, so no emails will be sent.' : 'That address is already subscribed.')
    setEmail('')
  }
  return (
    <form onSubmit={submit} noValidate className="max-w-md">
      <h2 className="title text-2xl">One useful health note a month</h2>
      <p className="mt-2 text-white/75">Written by our doctors. No promotions.</p>
      <div className="mt-5 flex rounded-full bg-white/10 p-1.5 ring-1 ring-white/25 focus-within:ring-2 focus-within:ring-teal-light">
        <label htmlFor="news" className="sr-only">Email address</label>
        <input id="news" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} aria-describedby={error ? 'news-e' : undefined} placeholder="name@example.com" className="min-w-0 flex-1 bg-transparent px-4 outline-none placeholder:text-white/60" />
        <Button type="submit" size="sm" variant="light">Subscribe</Button>
      </div>
      {error && <p id="news-e" role="alert" className="mt-2 text-sm text-[#ffb3aa]">{error}</p>}
    </form>
  )
}

const FOOT: [string, [string, string][]][] = [
  ['Visit', [['Book an appointment', '/book'], ['Our doctors', '/doctors'], ['Track booking', '/track'], ['Emergency help', '/#emergency']]],
  ['Clinic', [['About us', '/#about'], ['Specialties', '/#specialties'], ['Health insights', '/insights'], ['Questions', '/#faq'], ['Contact', '/#contact']]],
  ['Demo', [['About this demo', '/about-this-demo'], ['Admin dashboard', '/admin']]],
]
const Footer = () => (
  <footer className="relative overflow-hidden bg-deep text-white">
    <Mark light className="pointer-events-none absolute -right-24 -bottom-32 size-[30rem] opacity-[0.07]" />
    <div className="wrap relative py-16 md:py-20">
      <div className="grid gap-12 lg:grid-cols-[1.2fr_1.4fr]">
        <Newsletter />
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {FOOT.map(([h, links]) => (
            <nav key={h} aria-label={h}>
              <h3 className="font-semibold">{h}</h3>
              <ul className="mt-3 grid">{links.map(([l, to]) => <li key={to}><Link to={to} className="inline-block py-1.5 text-white/75 hover:text-white">{l}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="mt-14 flex flex-wrap items-end justify-between gap-8 border-t border-white/15 pt-8">
        <div><Logo light /><address className="mt-4 text-sm leading-relaxed text-white/70 not-italic">{CLINIC.address.map((l) => <span key={l} className="block">{l}</span>)}</address></div>
        <div className="max-w-md text-sm leading-relaxed text-white/70">
          <p>Aura is a fictional clinic made for demonstration. The doctors, patients and prices are invented, and nothing here is medical advice.</p>
          <p className="mt-3 text-white/90">Digital Experience Crafted by NexEdge Systems</p>
        </div>
      </div>
    </div>
  </footer>
)

export const Layout = () => {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) { window.scrollTo({ top: 0, behavior: 'instant' }); return }
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 80)
    return () => clearTimeout(t)
  }, [pathname, hash])
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 rounded-full bg-navy px-5 py-3 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      <p className="relative z-10 bg-navy px-4 py-2 text-center text-[0.8rem] leading-snug text-white">Fictional demo clinic. Please don’t enter real patient details. <Link to="/about-this-demo" className="font-semibold whitespace-nowrap underline underline-offset-2">About this demo</Link></p>
      <Header />
      <main id="main" className="flex-1">
        <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
          <Suspense fallback={<PageSkeleton />}><Outlet /></Suspense>
        </motion.div>
      </main>
      <Footer />
      <Chatbot />
    </div>
  )
}
