import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ARTICLES, FAQS, TESTIMONIALS } from '../../data/content'
import { Art } from '../Art'
import { LinkButton } from '../ui'
import { Head } from './Head'

const VISIT_STEPS = [
  ['10:20', 'You walk in', 'Show your appointment ID at the desk. No clipboard, no forms.'],
  ['10:30', 'You’re with your doctor', 'They have already read your notes. You get the full half hour.'],
  ['10:55', 'You leave with a plan', 'What to do, what to expect and when to come back, in writing.'],
  ['Next day', 'We check in', 'A short message asks how you are doing. A person reads the reply.'],
]
const WHY = [
  ['One set of notes', 'Every doctor here reads the same record, so you never repeat your history.'],
  ['The price is the price', 'The fee you see when booking is what you pay. We tell you before suggesting any paid test.'],
  ['Half an hour, always', 'We book two patients an hour, not six. That is why we run on time.'],
  ['Care in your language', 'English, Hindi, Marathi, Gujarati or Punjabi. Pick a doctor who speaks yours.'],
]

export const About = () => (
  <section id="about" className="wrap py-20 md:py-28">
    <div className="grid gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
      <div>
        <Head title="A clinic built around the half hour that matters" />
        <div className="mt-6 max-w-lg space-y-4 text-lg leading-relaxed text-muted">
          <p>Aura started with a simple complaint: two hours in a waiting room for four minutes with a doctor. So we took the waiting room apart.</p>
          <p>Booking, records and payments happen quietly in the background. What’s left is time with someone who listens.</p>
        </div>
        <LinkButton className="mt-8" variant="outline" to="/doctors">Meet the doctors</LinkButton>
      </div>
      <div className="rounded-[2rem] bg-mist p-6 sm:p-9">
        <h3 className="title text-xl">A typical visit</h3>
        <ol className="mt-6">
          {VISIT_STEPS.map(([t, h, p], i) => (
            <li key={t} className="grid grid-cols-[4.6rem_1.25rem_1fr] gap-x-3 sm:gap-x-5">
              <span className="title pt-0.5 text-right text-base">{t}</span>
              <span className="relative flex justify-center">
                <span className="relative z-10 mt-1.5 size-4 rounded-full border-4 border-teal bg-white" />
                {i < VISIT_STEPS.length - 1 && <span className="absolute top-3 -bottom-2 w-0.5 bg-sky-200" />}
              </span>
              <div className="pb-7"><p className="text-lg font-semibold">{h}</p><p className="mt-1 leading-relaxed text-muted">{p}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </div>
    <h2 className="title mt-20 text-3xl sm:text-4xl">Why patients choose us</h2>
    <dl className="mt-8 grid gap-x-10 border-t border-line sm:grid-cols-2">
      {WHY.map(([h, p]) => <div key={h} className="border-b border-line py-6"><dt className="title text-xl">{h}</dt><dd className="mt-2 max-w-md leading-relaxed text-muted">{p}</dd></div>)}
    </dl>
  </section>
)

export const Testimonials = () => {
  const [i, setI] = useState(0)
  const t = TESTIMONIALS[i]
  const go = (n: number) => setI((i + n + TESTIMONIALS.length) % TESTIMONIALS.length)
  const arrow = 'grid size-12 place-items-center rounded-full bg-white transition-colors hover:bg-navy hover:text-white'
  return (
    <section aria-label="Patient stories" className="bg-[linear-gradient(180deg,#e3f0fb,#f3f8fd)] py-20 md:py-28">
      <div className="wrap">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="title text-2xl">Patient stories</h2>
          <p className="rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-muted">Fictional stories, written for this demo</p>
        </div>
        <div className="mt-10 grid min-h-[21rem] content-start sm:min-h-[16rem]" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.figure key={i} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
              <blockquote className="title max-w-4xl text-[1.7rem] !leading-[1.22] sm:text-[2.6rem]">“{t.quote}”</blockquote>
              <figcaption className="mt-7"><span className="block font-semibold">{t.name}</span><span className="text-muted">{t.who}. {t.about}.</span></figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>
        <div className="mt-8 flex items-center gap-2">
          <button className={arrow} aria-label="Previous story" onClick={() => go(-1)}><ArrowLeft className="size-5" /></button>
          <button className={arrow} aria-label="Next story" onClick={() => go(1)}><ArrowRight className="size-5" /></button>
          <span className="ml-2 text-sm text-muted">{i + 1} of {TESTIMONIALS.length}</span>
        </div>
      </div>
    </section>
  )
}

export const Insights = () => {
  const [lead, ...rest] = ARTICLES
  return (
    <section className="wrap py-20 md:py-28">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Head title="Health insights">Short, practical reading for everyday questions.</Head>
        <LinkButton variant="outline" to="/insights">All articles</LinkButton>
      </div>
      <div className="mt-10 grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
        <Link to={`/insights/${lead.slug}`} className="group block">
          <div className="overflow-hidden rounded-[2rem]"><Art kind={lead.art} className="aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-[1.03]" /></div>
          <h3 className="title mt-5 text-2xl group-hover:text-teal sm:text-3xl">{lead.title}</h3>
          <p className="mt-2 max-w-xl leading-relaxed text-muted">{lead.summary}</p>
        </Link>
        <div className="grid content-start gap-6">
          {rest.map((a) => (
            <Link key={a.slug} to={`/insights/${a.slug}`} className="group grid grid-cols-[7.5rem_1fr] items-center gap-5 sm:grid-cols-[10rem_1fr]">
              <div className="overflow-hidden rounded-2xl"><Art kind={a.art} className="aspect-[5/4] w-full transition-transform duration-500 group-hover:scale-105" /></div>
              <div><h3 className="title text-lg group-hover:text-teal sm:text-xl">{a.title}</h3><p className="mt-1.5 text-sm text-muted">{a.topic}, {a.minutes} min read</p></div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

export const Faq = () => (
  <section id="faq" className="wrap grid gap-10 pb-20 md:pb-28 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
    <Head title="Good questions">Anything else? Ask the assistant in the corner, or send us a message below.</Head>
    <div className="border-t border-line">
      {FAQS.map(([q, a]) => (
        <details key={q} name="faq" className="group border-b border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold hover:text-teal [&::-webkit-details-marker]:hidden">{q}<ChevronDown className="size-5 shrink-0 transition-transform duration-300 group-open:rotate-180" /></summary>
          <p className="max-w-2xl pb-6 leading-relaxed text-muted">{a}</p>
        </details>
      ))}
    </div>
  </section>
)
