import { Pencil, Plus } from 'lucide-react'
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Button, DoctorPhoto, Field, LinkButton, Modal, cx, toast } from '../components/ui'
import { ALL_SLOTS, SPECIALTIES, range } from '../data/doctors'
import { DAYS, daysLabel, fmtTime, inr, today } from '../lib/dates'
import { saveDoctor, useStore } from '../lib/store'
import { SHARED } from '../lib/remote'
import type { Doctor } from '../lib/types'
import { PageHead } from './Shell'

type Form = Omit<Doctor, 'experience' | 'fee' | 'languages' | 'focus'> & { experience: string; fee: string; languages: string; focus: string }
type Errors = Partial<Record<keyof Form, string>>
const toForm = (d: Doctor): Form => ({ ...d, experience: String(d.experience), fee: String(d.fee), languages: d.languages.join(', '), focus: d.focus.join(', ') })
const BLANK: Form = { id: '', name: 'Dr. ', specialty: '', qualifications: '', experience: '', fee: '', days: [1, 2, 3, 4, 5], slots: range('10:00', '13:00'), languages: 'English, Hindi', focus: '', bio: '', active: true }
const split = (v: string) => [...new Set(v.split(',').map((x) => x.trim()).filter(Boolean))]

/** Shrinks an uploaded photo so it fits comfortably in local storage. */
const shrink = async (file: File) => {
  const img = await createImageBitmap(file)
  const k = Math.min(1, 640 / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * k)
  c.height = Math.round(img.height * k)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.82)
}

const Editor = ({ start, onDone }: { start: Form; onDone: () => void }) => {
  const s = useStore()
  const [f, setF] = useState(start)
  const [err, setErr] = useState<Errors>({})
  const put = (p: Partial<Form>) => { setF((x) => ({ ...x, ...p })); setErr((e) => ({ ...e, ...Object.fromEntries(Object.keys(p).map((k) => [k, undefined])) })) }
  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return toast('Choose an image file, such as a JPG or PNG', 'bad')
    try { put({ photo: await shrink(file), cutout: undefined }) } catch { toast('That image couldn’t be read. Try a JPG or PNG.', 'bad') }
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const x: Errors = {}
    const bare = f.name.replace(/^dr\.?\s*/i, '').trim()
    if (bare.length < 3) x.name = 'Enter the doctor’s full name'
    if (f.specialty.trim().length < 3) x.specialty = 'Enter a specialty'
    if (f.qualifications.trim().length < 2) x.qualifications = 'Enter qualifications, such as MBBS, MD'
    if (!/^\d{1,2}$/.test(f.experience.trim()) || +f.experience > 60) x.experience = 'Enter years from 0 to 60'
    if (!/^\d{2,6}$/.test(f.fee.trim())) x.fee = 'Enter a fee in rupees, such as 900'
    if (!split(f.languages).length) x.languages = 'Add at least one language'
    if (!f.days.length) x.days = 'Choose at least one day'
    if (!f.slots.length) x.slots = 'Choose at least one time'
    setErr(x)
    if (Object.keys(x).length) return toast('Some details need fixing before you can save', 'bad')
    let id = f.id
    if (!id) {
      const base = bare.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'doctor'
      id = base
      for (let n = 2; s.doctors.some((d) => d.id === id); n++) id = `${base}-${n}`
    }
    const failed = await saveDoctor({
      ...f, id, name: `Dr. ${bare}`, specialty: f.specialty.trim(), qualifications: f.qualifications.trim(), experience: +f.experience, fee: +f.fee,
      languages: split(f.languages), focus: split(f.focus).length ? split(f.focus) : [f.specialty.trim()], bio: f.bio.trim() || `Dr. ${bare} is a ${f.specialty.trim().toLowerCase()} at Aura.`, slots: [...f.slots].sort(), days: [...f.days].sort(),
    })
    toast(failed ?? `Dr. ${bare} saved`, failed ? 'bad' : 'good')
    if (failed && SHARED) return
    onDone()
  }
  const upcoming = f.id ? s.appointments.filter((a) => a.doctorId === f.id && a.date >= today() && (a.status === 'pending' || a.status === 'confirmed')).length : 0
  const chip = (on: boolean) => cx('min-h-10 rounded-xl px-3 text-sm font-semibold transition-colors', on ? 'bg-navy text-white' : 'bg-mist ring-1 ring-line ring-inset hover:bg-sky-100')
  const flip = <T,>(l: T[], v: T) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v])
  return (
    <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
      <div className="flex items-center gap-5 sm:col-span-2">
        <DoctorPhoto key={f.photo?.slice(-40)} doc={{ ...f, name: f.name.trim().length > 3 ? f.name : 'New Doctor', experience: 0, fee: 0, languages: [], focus: [] }} eager className="size-24 shrink-0 rounded-2xl" />
        <div><label className="inline-flex min-h-10 cursor-pointer items-center rounded-full px-4 text-sm font-semibold ring-1 ring-[#b4c8db] ring-inset focus-within:outline-3 focus-within:outline-teal-light hover:bg-sky-100">{f.photo ? 'Change photo' : 'Add photo'}<input type="file" accept="image/*" className="sr-only" onChange={upload} /></label><p className="mt-2 text-sm text-muted">{SHARED ? 'Shown on the public website.' : 'Stays in this browser.'} Initials show if there’s no photo.</p></div>
      </div>
      <Field label="Full name" error={err.name}>{(a) => <input {...a} className="field" maxLength={50} autoComplete="off" value={f.name} onChange={(e) => put({ name: e.target.value })} />}</Field>
      <Field label="Specialty" error={err.specialty}>{(a) => <><input {...a} list="specs" className="field" maxLength={40} value={f.specialty} onChange={(e) => put({ specialty: e.target.value })} /><datalist id="specs">{SPECIALTIES.map((x) => <option key={x.name} value={x.name} />)}</datalist></>}</Field>
      <div className="sm:col-span-2"><Field label="Qualifications" error={err.qualifications}>{(a) => <input {...a} className="field" maxLength={80} value={f.qualifications} onChange={(e) => put({ qualifications: e.target.value })} />}</Field></div>
      <Field label="Experience in years" error={err.experience}>{(a) => <input {...a} inputMode="numeric" className="field" value={f.experience} onChange={(e) => put({ experience: e.target.value })} />}</Field>
      <Field label="Consultation fee in ₹" error={err.fee}>{(a) => <input {...a} inputMode="numeric" className="field" value={f.fee} onChange={(e) => put({ fee: e.target.value })} />}</Field>
      <Field label="Languages" error={err.languages} hint="Separate with commas">{(a) => <input {...a} className="field" value={f.languages} onChange={(e) => put({ languages: e.target.value })} />}</Field>
      <Field label="Areas of focus" hint="Separate with commas">{(a) => <input {...a} className="field" value={f.focus} onChange={(e) => put({ focus: e.target.value })} />}</Field>
      <div className="sm:col-span-2"><Field label="Short bio">{(a) => <textarea {...a} rows={3} maxLength={400} className="field" value={f.bio} onChange={(e) => put({ bio: e.target.value })} />}</Field></div>
      <fieldset className="sm:col-span-2"><legend className="mb-2 text-sm font-semibold">Available days</legend><div className="flex flex-wrap gap-2">{[1, 2, 3, 4, 5, 6, 0].map((d) => <button type="button" key={d} aria-pressed={f.days.includes(d)} onClick={() => put({ days: flip(f.days, d) })} className={chip(f.days.includes(d))}>{DAYS[d]}</button>)}</div>{err.days && <p className="mt-2 text-sm font-medium text-alert">{err.days}</p>}</fieldset>
      <fieldset className="sm:col-span-2"><legend className="mb-2 text-sm font-semibold">Time slots</legend><div className="grid grid-cols-4 gap-2 sm:grid-cols-6">{ALL_SLOTS.map((t) => <button type="button" key={t} aria-pressed={f.slots.includes(t)} onClick={() => put({ slots: flip(f.slots, t) })} className={cx(chip(f.slots.includes(t)), '!px-1 text-xs sm:text-sm')}>{fmtTime(t)}</button>)}</div>{err.slots && <p className="mt-2 text-sm font-medium text-alert">{err.slots}</p>}</fieldset>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-mist p-4 sm:col-span-2"><input type="checkbox" checked={f.active} onChange={(e) => put({ active: e.target.checked })} className="mt-0.5 size-5 accent-teal" /><span><b>Taking bookings</b><span className="block text-sm text-muted">{!f.active && upcoming ? `Hidden from the website. ${upcoming} upcoming appointments stay in place.` : 'Turn off to hide this doctor from the website.'}</span></span></label>
      <div className="flex flex-wrap gap-3 sm:col-span-2"><Button type="submit">Save doctor</Button><Button variant="outline" onClick={onDone}>Discard changes</Button></div>
    </form>
  )
}

export default function DoctorsAdmin() {
  const s = useStore()
  const [edit, setEdit] = useState<Form | null>(null)
  return (
    <>
      <PageHead title="Doctors" note="Changes show on the website straight away."><Button onClick={() => setEdit(BLANK)}><Plus className="size-5" />Add doctor</Button></PageHead>
      <ul className="grid gap-4 xl:grid-cols-2">
        {s.doctors.map((d) => {
          const week = s.appointments.filter((a) => a.doctorId === d.id && a.date >= today() && (a.status === 'pending' || a.status === 'confirmed')).length
          return (
            <li key={d.id} className="flex flex-wrap items-start gap-5 rounded-3xl bg-white p-5 ring-1 ring-line">
              <DoctorPhoto doc={d} className="size-24 shrink-0 rounded-2xl sm:size-28" />
              <div className="min-w-0 flex-1 basis-48">
                <h2 className="title text-xl">{d.name}</h2>
                <p className="text-muted">{d.specialty}</p>
                <p className="mt-2 text-sm">{inr(d.fee)}, {d.experience} years, {d.slots.length} slots a day</p>
                <p className="text-sm text-muted">{daysLabel(d.days)}</p>
                <p className="mt-2 text-sm font-semibold">{d.active ? <span className="text-teal-dark">{week} upcoming</span> : <span className="text-alert">Not taking bookings</span>}</p>
              </div>
              <div className="flex gap-2 sm:flex-col"><Button size="sm" variant="outline" aria-label={`Edit ${d.name}`} onClick={() => setEdit(toForm(d))}><Pencil className="size-4" />Edit</Button><LinkButton size="sm" variant="ghost" to={`/admin/appointments?doctor=${d.id}`}>Bookings</LinkButton></div>
            </li>
          )
        })}
      </ul>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? `Edit ${edit.name}` : 'Add a doctor'} wide>{edit && <Editor start={edit} onDone={() => setEdit(null)} />}</Modal>
    </>
  )
}
