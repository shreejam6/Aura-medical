import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { STATUS, type Doctor, type Status } from '../lib/types'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/* Buttons */
const VARIANTS = {
  primary: 'bg-navy text-white hover:bg-teal shadow-[inset_0_1px_0_rgb(255_255_255/0.16)]',
  teal: 'bg-teal text-white hover:bg-teal-dark',
  light: 'bg-white text-navy hover:bg-sky-100',
  outline: 'bg-white/60 text-navy ring-1 ring-inset ring-[#b4c8db] hover:bg-white hover:ring-navy',
  ghost: 'text-navy hover:bg-sky-100',
  dark: 'bg-white/10 text-white ring-1 ring-inset ring-white/25 hover:bg-white/20',
  danger: 'bg-alert text-white hover:bg-[#98261f]',
}
type Look = { variant?: keyof typeof VARIANTS; size?: 'sm' | 'md' | 'lg'; className?: string }
const look = ({ variant = 'primary', size = 'md', className }: Look) =>
  cx(
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-[background-color,box-shadow,color,transform,opacity] duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45',
    { sm: 'min-h-10 px-4 text-sm', md: 'min-h-12 px-6 text-[0.95rem]', lg: 'min-h-14 px-7 text-base' }[size],
    VARIANTS[variant],
    className,
  )
export const Button = ({ variant, size, className, type = 'button', ...p }: Look & ButtonHTMLAttributes<HTMLButtonElement>) => <button type={type} className={look({ variant, size, className })} {...p} />
export const LinkButton = ({ variant, size, className, to, children, onClick }: Look & { to: string; children: ReactNode; onClick?: () => void }) => (
  <Link to={to} onClick={onClick} className={look({ variant, size, className })}>{children}</Link>
)
export const anchorLook = look

/* Toasts */
type ToastItem = { id: number; text: string; tone: 'good' | 'bad' }
let toasts: ToastItem[] = []
let tid = 0
const subs = new Set<() => void>()
const push = () => subs.forEach((f) => f())
export const toast = (text: string, tone: ToastItem['tone'] = 'good') => {
  const id = ++tid
  toasts = [...toasts.slice(-2), { id, text, tone }]
  push()
  setTimeout(() => { toasts = toasts.filter((t) => t.id !== id); push() }, 4800)
}
export const Toaster = () => {
  const list = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => toasts)
  const ref = useRef<HTMLDivElement>(null)
  // A popover sits in the browser's top layer, so toasts stay visible above open dialogs.
  useEffect(() => {
    const el = ref.current
    if (!el?.showPopover) return
    if (el.matches(':popover-open')) el.hidePopover()
    if (list.length) el.showPopover()
  }, [list])
  return (
    <div ref={ref} popover="manual" role="status" aria-live="polite" className="pointer-events-none fixed inset-auto top-20 right-4 left-4 m-0 w-auto overflow-visible bg-transparent sm:left-auto sm:w-96">
      <div className="grid gap-2">
        <AnimatePresence initial={false}>
          {list.map((t) => (
            <motion.div key={t.id} layout initial={{ opacity: 0, y: -16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.22 }}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl bg-navy p-4 text-sm leading-snug text-white shadow-lift ring-1 ring-white/25">
              {t.tone === 'good' ? <CheckCircle2 className="size-5 shrink-0 text-teal-light" /> : <AlertCircle className="size-5 shrink-0 text-[#ff9b90]" />}
              <span>{t.text}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}

/* Modal: a native dialog gives us focus trapping and Escape for free */
const ModalInner = ({ onClose, title, children, wide }: { onClose: () => void; title: string; children: ReactNode; wide?: boolean }) => {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    const prev = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => { document.documentElement.style.overflow = prev }
  }, [])
  return (
    <motion.dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose() }} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
      className="fixed inset-0 m-0 flex h-dvh w-screen items-end justify-center bg-deep/55 p-0 text-left text-ink backdrop-blur-sm backdrop:bg-transparent sm:items-center sm:p-6">
      <motion.div initial={{ y: 40, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 24, scale: 0.98 }} transition={{ type: 'spring', stiffness: 380, damping: 34 }}
        className={cx('flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-lift sm:rounded-3xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="flex items-center justify-between gap-4 border-b border-line py-3 pr-3 pl-6">
          <h2 id={id} className="title text-lg">{title}</h2>
          <button aria-label="Close" onClick={onClose} className="grid size-11 place-items-center rounded-full hover:bg-sky-100"><X className="size-5" /></button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-6">{children}</div>
      </motion.div>
    </motion.dialog>
  )
}
export const Modal = ({ open, ...p }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) => <AnimatePresence>{open && <ModalInner {...p} />}</AnimatePresence>

/* Form field */
export const Field = ({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: (a: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode }) => {
  const id = useId()
  const note = error || hint
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': note ? `${id}-n` : undefined })}
      {note && <p id={`${id}-n`} className={cx('mt-1.5 text-sm', error ? 'font-medium text-alert' : 'text-muted')}>{note}</p>}
    </div>
  )
}

const TONE: Record<Status, string> = { pending: 'bg-amber-100 text-amber', confirmed: 'bg-sky-100 text-[#174a94]', completed: 'bg-teal-100 text-teal-dark', cancelled: 'bg-alert-100 text-alert' }
export const StatusBadge = ({ status }: { status: Status }) => (
  <span className={cx('inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold', TONE[status])}><span className="size-1.5 rounded-full bg-current" />{STATUS[status]}</span>
)

/* Photo with a skeleton while loading, initials when there is none */
export const DoctorPhoto = ({ doc, className, eager }: { doc: Doctor; className?: string; eager?: boolean }) => {
  const [state, setState] = useState<'loading' | 'ok' | 'bad'>('loading')
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => { if (ref.current?.complete && ref.current.naturalWidth) setState('ok') }, [doc.photo])
  if (!doc.photo || state === 'bad') {
    const initials = doc.name.replace(/^Dr\.?\s*/i, '').split(/\s+/).map((w) => w[0]).slice(0, 2).join('')
    return <div role="img" aria-label={doc.name} className={cx('@container grid place-items-center bg-gradient-to-b from-sky-200 to-sky-100', className)}><span className="title text-[38cqw] text-navy/70">{initials}</span></div>
  }
  return (
    <div className={cx('overflow-hidden', state === 'loading' && 'skeleton', className)}>
      <img ref={ref} src={doc.photo} alt={`Portrait of ${doc.name}`} width={960} height={1196} loading={eager ? 'eager' : 'lazy'} onLoad={() => setState('ok')} onError={() => setState('bad')}
        className={cx('size-full object-cover object-top transition-[opacity,transform] duration-500 group-hover:scale-[1.03]', state === 'loading' && 'opacity-0')} />
    </div>
  )
}

export const PageSkeleton = () => (
  <div className="wrap grid gap-6 py-16" role="status" aria-label="Loading page">
    <div className="skeleton h-14 max-w-xl rounded-2xl" />
    <div className="skeleton h-5 max-w-md rounded-lg" />
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-80 rounded-3xl" />)}</div>
  </div>
)

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="rounded-3xl border border-dashed border-[#b4c8db] bg-mist px-6 py-14 text-center"><p className="title text-xl">{title}</p><div className="mx-auto mt-2 max-w-md text-muted">{children}</div></div>
)

export const CallButton = ({ number, label, className }: { number: string; label: string; className?: string }) => <a href={`tel:${number}`} className={className}>{label}</a>
