import { DoctorCard } from '../components/DoctorCard'
import { Board, Specialties } from '../components/home/Care'
import { Head } from '../components/home/Head'
import { Hero } from '../components/home/Hero'
import { Contact, Emergency } from '../components/home/Reach'
import { About, Faq, Insights, Testimonials } from '../components/home/Stories'
import { LinkButton } from '../components/ui'
import { useStore } from '../lib/store'

export default function Home() {
  const doctors = useStore().doctors.filter((d) => d.active).slice(0, 4)
  return (
    <>
      <Hero />
      <Specialties />
      <section className="wrap pb-20 md:pb-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Head title="Doctors who take their time">Read about them, check when they’re free, and book directly.</Head>
          <LinkButton variant="outline" to="/doctors">All doctors</LinkButton>
        </div>
        <div className="mt-10 grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">{doctors.map((d) => <DoctorCard key={d.id} doc={d} />)}</div>
      </section>
      <Board />
      <About />
      <Testimonials />
      <Insights />
      <Faq />
      <Emergency />
      <Contact />
    </>
  )
}
