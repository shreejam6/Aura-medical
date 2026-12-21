import { CLINIC } from '../data/content'
import { SPECIALTIES } from '../data/doctors'
import { addDays, daysLabel, fmtTime, inr, relDay, today, weekday } from './dates'
import { getState, nextOpen, openCount } from './store'

export type Reply = { text: string; links?: [string, string][] }
export const SUGGESTIONS = ['Who is available today?', 'What are your timings?', 'How do I book?', 'Consultation fees', 'Where are you?']

const has = (q: string, ...w: string[]) => w.some((x) => new RegExp(`\\b${x}`, 'i').test(q))

/** Predefined answers only. Availability and fees are read from the live schedule. */
export const answer = (q: string): Reply => {
  const s = getState()
  const doctors = s.doctors.filter((d) => d.active)
  if (has(q, 'emergency', 'chest pain', 'can.?t breathe', 'breathless', 'unconscious', 'bleeding', 'stroke', 'heart attack', 'suicid', 'overdose', 'ambulance'))
    return { text: 'If this is an emergency, call 112 now, or 108 for an ambulance. I’m an automated demo assistant and can’t assess symptoms.', links: [['Emergency help', '/#emergency']] }

  const named = doctors.find((d) => d.name.toLowerCase().replace('dr. ', '').split(' ').some((p) => p.length > 2 && new RegExp(`\\b${p.replace(/[^a-z]/g, '')}\\b`, 'i').test(q)))
  const spec: [RegExp, string][] = [[/cardio|heart|\bbp\b/i, 'Cardiologist'], [/derma|skin|hair|acne/i, 'Dermatologist'], [/ortho|bone|joint|knee|back pain|shoulder/i, 'Orthopedic Specialist'], [/general|physician|\bgp\b|fever|cold|cough|family/i, 'General Physician']]
  const wanted = spec.find(([re]) => re.test(q))?.[1]
  const doc = named ?? doctors.find((d) => d.specialty === wanted)

  if (doc) {
    const n = nextOpen(s, doc)
    return {
      text: `${named ? '' : 'I can’t advise on symptoms, but the right person to see is '}${doc.name}${named ? ' is our' : ', our'} ${doc.specialty.toLowerCase()}${named ? '. They see' : ', who sees'} patients ${daysLabel(doc.days)} and ${named ? 'charge' : 'charges'} ${inr(doc.fee)}.${n ? ` Next open slot: ${relDay(n.date)} at ${fmtTime(n.time)}.` : ' There are no open slots right now.'}`,
      links: [...(n ? [['Book this slot', `/book?doctor=${doc.id}&date=${n.date}&time=${n.time}`] as [string, string]] : []), ['View profile', `/doctors/${doc.id}`]],
    }
  }
  if (has(q, 'fee', 'cost', 'price', 'charge', 'how much', 'pay', 'rupee'))
    return { text: `Consultation fees:\n${doctors.map((d) => `${d.name}: ${inr(d.fee)}`).join('\n')}\n\nFollow-ups within 30 days are 60% of the fee. You pay at the clinic.`, links: [['Compare doctors', '/doctors']] }
  if (has(q, 'available', 'availability', 'today', 'tomorrow', 'free', 'slot', 'doctor', 'who')) {
    const day = has(q, 'tomorrow') ? addDays(today(), 1) : today()
    const list = doctors.map((d) => ({ d, n: openCount(s, d, day) })).filter((x) => x.n)
    if (list.length) return { text: `${relDay(day)}:\n${list.map(({ d, n }) => `${d.name}: ${n} open ${n === 1 ? 'slot' : 'slots'}`).join('\n')}`, links: [['See open times', '/#availability'], ['Book', '/book']] }
    const next = doctors.map((d) => ({ d, n: nextOpen(s, d) })).filter((x) => x.n).sort((a, b) => (a.n!.date + a.n!.time).localeCompare(b.n!.date + b.n!.time))[0]
    return { text: `${weekday(day) === 0 ? 'We’re closed on Sundays.' : `No open slots ${relDay(day).toLowerCase()}.`}${next ? ` The next one is ${relDay(next.n!.date)} at ${fmtTime(next.n!.time)} with ${next.d.name}.` : ''}`, links: [['Book', '/book']] }
  }
  if (has(q, 'time', 'timing', 'hour', 'open', 'close', 'sunday', 'when')) return { text: CLINIC.hours.map(([d, h]) => `${d}: ${h}`).join('\n'), links: [['Book a visit', '/book']] }
  if (has(q, 'where', 'location', 'address', 'map', 'direction', 'parking', 'reach')) return { text: `${CLINIC.address.join('\n')}\n\nThis is a fictional address.`, links: [['See the map', '/#contact']] }
  if (has(q, 'cancel', 'reschedule', 'track', 'status', 'my appointment', 'my booking')) return { text: 'Enter your appointment ID and mobile number on the Track booking page. You can see the status or cancel from there. To change the time, cancel and book a new slot.', links: [['Track booking', '/track']] }
  if (has(q, 'book', 'appointment', 'schedule', 'consult')) return { text: 'Pick a specialty and doctor, choose a date and time, then add your details. You’ll get an appointment ID at the end.', links: [['Book an appointment', '/book']] }
  if (has(q, 'special', 'treat', 'service', 'department')) return { text: `We cover:\n${SPECIALTIES.map((x) => `${x.name}: ${x.plain.toLowerCase()}`).join('\n')}`, links: [['See specialties', '/#specialties']] }
  if (has(q, 'pain', 'symptom', 'medicine', 'tablet', 'diagnos', 'sick', 'ill', 'rash', 'headache', 'dose')) return { text: 'I can’t give medical advice. A general physician is the right first person to ask.', links: [['Book a general physician', '/book?specialty=General%20Physician'], ['Emergency help', '/#emergency']] }
  if (has(q, 'hi', 'hello', 'hey', 'namaste')) return { text: 'Hello! I can help with timings, doctors, booking, fees and directions.' }
  if (has(q, 'thank')) return { text: 'You’re welcome. Take care.' }
  return { text: 'I only know about timings, doctors, booking, fees and our location. Try one of these, or send the clinic a message.', links: [['Contact the clinic', '/#contact']] }
}
