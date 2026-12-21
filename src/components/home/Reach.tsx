import { Clock, Mail, MapPin, Phone, Siren } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { CLINIC } from '../../data/content'
import { addMessage, cleanPhone, isEmail, isPhone } from '../../lib/store'
import { SHARED } from '../../lib/remote'
import { Button, CallButton, Field, LinkButton, Modal, anchorLook, toast } from '../ui'
import { Head } from './Head'

export const Emergency = () => {
  const [open, setOpen] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CLINIC.phone)
      toast('Number copied')
    } catch {
      toast(`Couldn’t copy. The number is ${CLINIC.phone}`, 'bad')
    }
  }
  return (
    <section id="emergency" className="wrap pb-20 md:pb-28">
      <div className="grid items-center gap-8 rounded-[2rem] border-2 border-alert/25 bg-alert-100 p-6 sm:p-10 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <Siren className="size-9 text-alert" />
          <h2 className="title mt-4 text-3xl sm:text-4xl">In an emergency, call 112 first</h2>
          <p className="mt-3 max-w-xl text-lg leading-relaxed text-[#5d3a3a]">Aura is not an emergency service. For chest pain, trouble breathing, heavy bleeding, signs of a stroke or loss of consciousness, call 112 or go to the nearest hospital.</p>
        </div>
        <div className="grid gap-3">
          <CallButton number="112" label="Call 112, emergency" className={anchorLook({ variant: 'danger', size: 'lg' })} />
          <CallButton number="108" label="Call 108, ambulance" className={anchorLook({ variant: 'light', size: 'lg' })} />
          <Button variant="ghost" className="hover:bg-white/60" onClick={() => setOpen(true)}><Phone className="size-5" />Urgent, not an emergency</Button>
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Clinic urgent desk">
        <p className="leading-relaxed text-muted">For problems that can’t wait for a normal slot but aren’t life-threatening, call the desk between 9:00 AM and 8:00 PM, Monday to Saturday.</p>
        <p className="title mt-5 text-3xl">{CLINIC.phone}</p>
        <p className="mt-2 text-sm text-muted">This is a placeholder number for the demo and doesn’t connect.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={copy}>Copy number</Button>
          <LinkButton variant="outline" to="/book">Book the next open slot</LinkButton>
        </div>
      </Modal>
    </section>
  )
}

const BLANK = { name: '', contact: '', text: '' }

export const Contact = () => {
  const [f, setF] = useState(BLANK)
  const [err, setErr] = useState<Partial<typeof BLANK>>({})
  const [mapReady, setMapReady] = useState(false)
  const put = (k: keyof typeof BLANK) => (e: { target: { value: string } }) => {
    setF({ ...f, [k]: e.target.value })
    setErr({ ...err, [k]: undefined })
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const x: Partial<typeof BLANK> = {}
    if (f.name.trim().length < 2) x.name = 'Enter your name'
    if (!isEmail(f.contact) && !isPhone(f.contact)) x.contact = 'Enter a valid email or 10-digit mobile number'
    if (f.text.trim().length < 10) x.text = 'Add a little more detail, at least 10 characters'
    setErr(x)
    if (Object.keys(x).length) return
    const failed = await addMessage({ name: f.name.trim(), contact: isPhone(f.contact) ? cleanPhone(f.contact) : f.contact.trim(), text: f.text.trim() })
    if (failed) return toast(failed, 'bad')
    setF(BLANK)
    toast('Message saved. You can read it in the admin dashboard.')
  }
  return (
    <section id="contact" className="bg-mist py-20 md:py-28">
      <div className="wrap">
        <Head title="Find us in Koregaon Park" />
        <div className="mt-10 grid gap-6 lg:grid-cols-[1.45fr_1fr]">
          <div className="relative min-h-[36rem] overflow-hidden rounded-[2rem] bg-sky-100 lg:min-h-0">
            {!mapReady && <div className="skeleton absolute inset-0" />}
            <iframe title="Map of Koregaon Park, Pune" src={CLINIC.mapEmbed} loading="lazy" onLoad={() => setMapReady(true)} className="absolute inset-0 size-full border-0" />
            <div className="glass absolute inset-x-3 bottom-3 rounded-3xl p-5 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-80">
              <p className="flex gap-3"><MapPin className="mt-0.5 size-5 shrink-0 text-teal" /><span>{CLINIC.address.map((l) => <span key={l} className="block">{l}</span>)}</span></p>
              <p className="mt-3 flex gap-3"><Clock className="mt-0.5 size-5 shrink-0 text-teal" /><span>Mon to Sat, 9:00 AM to 8:00 PM<br />Closed Sunday</span></p>
              <a href={CLINIC.mapLink} target="_blank" rel="noreferrer" className={anchorLook({ size: 'sm', className: 'mt-4 w-full' })}>Open in Google Maps</a>
              <p className="mt-2 text-center text-xs text-muted">Shows the area. The clinic is fictional.</p>
            </div>
          </div>
          <form onSubmit={submit} noValidate className="grid content-start gap-4 rounded-[2rem] bg-white p-6 sm:p-8">
            <h3 className="title text-2xl">Send a message</h3>
            <p className="flex items-center gap-2 text-sm text-muted"><Mail className="size-4" />{CLINIC.email}</p>
            <Field label="Name" error={err.name}>{(a) => <input {...a} className="field" autoComplete="off" value={f.name} onChange={put('name')} />}</Field>
            <Field label="Email or mobile number" error={err.contact}>{(a) => <input {...a} className="field" autoComplete="off" value={f.contact} onChange={put('contact')} />}</Field>
            <Field label="How can we help?" error={err.text} hint={SHARED ? 'Goes to the demo admin. Please don’t share real medical details.' : 'Stays in this browser. Please don’t share real medical details.'}>{(a) => <textarea {...a} rows={4} maxLength={600} className="field" value={f.text} onChange={put('text')} />}</Field>
            <Button type="submit">Send message</Button>
          </form>
        </div>
      </div>
    </section>
  )
}
