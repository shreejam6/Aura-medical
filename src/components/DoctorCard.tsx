import { Link } from 'react-router-dom'
import { fmtTime, inr, relDay } from '../lib/dates'
import { nextOpen, useStore } from '../lib/store'
import type { Doctor } from '../lib/types'
import { DoctorPhoto, LinkButton } from './ui'

export const NextOpen = ({ doc }: { doc: Doctor }) => {
  const next = nextOpen(useStore(), doc)
  return next
    ? <span className="inline-flex items-center gap-2 text-sm font-semibold text-teal-dark"><span className="size-2 rounded-full bg-teal ring-4 ring-teal-100" />{relDay(next.date)}, {fmtTime(next.time)}</span>
    : <span className="text-sm font-semibold text-muted">No open slots</span>
}

export const DoctorCard = ({ doc }: { doc: Doctor }) => (
  <article className="group relative flex h-full flex-col">
    <Link to={`/doctors/${doc.id}`} tabIndex={-1} aria-hidden className="block"><DoctorPhoto doc={doc} className="aspect-[4/5] rounded-[2rem] bg-sky-100" /></Link>
    <div className="glass relative mx-3 -mt-24 flex flex-1 flex-col rounded-3xl p-5">
      <h3 className="title text-xl"><Link to={`/doctors/${doc.id}`} className="hover:text-teal">{doc.name}</Link></h3>
      <p className="mt-1 text-sm text-muted">{doc.specialty}, {doc.experience} years</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pb-4"><NextOpen doc={doc} /><span className="text-sm font-semibold">{inr(doc.fee)}</span></div>
      <div className="mt-auto grid gap-2">
        <LinkButton size="sm" to={`/book?doctor=${doc.id}`}>Book appointment</LinkButton>
        <LinkButton size="sm" variant="ghost" to={`/doctors/${doc.id}`}>View profile</LinkButton>
      </div>
    </div>
  </article>
)
