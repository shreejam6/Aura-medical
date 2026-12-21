import { AnimatePresence, motion } from 'framer-motion'
import { MessageCircle, SendHorizontal, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { SUGGESTIONS, answer, type Reply } from '../lib/chat'
import { Mark } from './Logo'
import { cx } from './ui'

type Msg = Reply & { me?: boolean; id: number }
const HELLO: Msg = { id: 0, text: 'Hello! Ask me about timings, doctors, booking, fees or directions. I give automated answers and can’t offer medical advice.' }

export const Chatbot = () => {
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([HELLO])
  const [busy, setBusy] = useState(false)
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const launcher = useRef<HTMLButtonElement>(null)
  const timer = useRef(0)
  const { pathname } = useLocation()
  useEffect(() => { const box = end.current?.parentElement; box?.scrollTo({ top: box.scrollHeight, behavior: 'smooth' }) }, [msgs, busy, open])
  useEffect(() => { if (open && matchMedia('(min-width: 640px)').matches) input.current?.focus() }, [open])
  useEffect(() => () => clearTimeout(timer.current), [])

  const ask = (q: string) => {
    if (!q.trim() || busy) return
    setMsgs((m) => [...m, { id: Date.now(), text: q.trim(), me: true }])
    setText('')
    setBusy(true)
    timer.current = window.setTimeout(() => {
      setMsgs((m) => [...m, { ...answer(q), id: Date.now() }])
      setBusy(false)
    }, 650)
  }
  const close = () => { setOpen(false); launcher.current?.focus() }
  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section role="dialog" aria-label="Aura assistant" onKeyDown={(e) => e.key === 'Escape' && close()} initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.97 }} transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="fixed inset-x-3 bottom-3 z-50 flex h-[min(38rem,calc(100dvh-1.5rem))] origin-bottom-right flex-col overflow-hidden rounded-3xl bg-white shadow-lift ring-1 ring-line sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96">
            <header className="flex items-center gap-3 bg-navy py-3 pr-2 pl-4 text-white">
              <Mark light className="size-9" />
              <div className="flex-1"><h2 className="font-semibold">Aura assistant</h2><p className="text-sm text-white/75">Automated answers, not medical advice</p></div>
              <button aria-label="Close assistant" onClick={close} className="grid size-11 place-items-center rounded-full hover:bg-white/10"><X className="size-5" /></button>
            </header>
            <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-mist p-4" aria-live="polite">
              {msgs.map((m) => (
                <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cx('flex flex-col', m.me ? 'items-end' : 'items-start')}>
                  <p className={cx('max-w-[86%] rounded-2xl px-4 py-2.5 text-[0.95rem] leading-relaxed whitespace-pre-line', m.me ? 'rounded-br-md bg-teal text-white' : 'rounded-bl-md bg-white ring-1 ring-line')}>{m.text}</p>
                  {m.links && <div className="mt-2 flex flex-wrap gap-2">{m.links.map(([l, to]) => <Link key={l} to={to} onClick={() => setOpen(false)} className="inline-flex min-h-10 items-center rounded-full bg-navy px-4 text-sm font-semibold text-white hover:bg-teal">{l}</Link>)}</div>}
                </motion.div>
              ))}
              {busy && <div role="status" aria-label="Assistant is typing" className="inline-flex gap-1.5 rounded-2xl rounded-bl-md bg-white px-4 py-4 ring-1 ring-line">{[0, 1, 2].map((i) => <span key={i} className="size-2 rounded-full bg-teal" style={{ animation: `typing 1s ${i * 0.16}s infinite` }} />)}</div>}
              <div ref={end} />
            </div>
            <div className="no-bar flex gap-2 overflow-x-auto px-4 pt-3">{SUGGESTIONS.map((s) => <button key={s} onClick={() => ask(s)} disabled={busy} className="min-h-10 shrink-0 rounded-full px-3.5 text-sm font-medium ring-1 ring-[#b4c8db] ring-inset hover:bg-sky-100 disabled:opacity-50">{s}</button>)}</div>
            <form onSubmit={(e: FormEvent) => { e.preventDefault(); ask(text) }} className="flex gap-2 p-4 pt-3">
              <label htmlFor="chat" className="sr-only">Your question</label>
              <input id="chat" ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={200} autoComplete="off" placeholder="Ask a question" className="field rounded-full px-5" />
              <button aria-label="Send" disabled={!text.trim() || busy} className="grid size-12 shrink-0 place-items-center rounded-full bg-navy text-white hover:bg-teal disabled:opacity-40"><SendHorizontal className="size-5" /></button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
      <button ref={launcher} aria-label="Open Aura assistant" aria-expanded={open} onClick={() => setOpen(true)}
        className={cx('fixed right-4 z-30 flex h-14 items-center gap-2.5 rounded-full bg-navy px-4 font-semibold text-white shadow-lift transition-[background-color,opacity] hover:bg-teal sm:right-6 sm:px-5', open && 'pointer-events-none opacity-0', pathname === '/book' ? 'max-lg:hidden bottom-6' : 'bottom-4 sm:bottom-6')}>
        <MessageCircle className="size-6" /><span className="max-sm:hidden">Ask Aura</span>
      </button>
    </>
  )
}
