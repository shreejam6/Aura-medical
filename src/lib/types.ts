export type VisitType = 'clinic' | 'video' | 'followup'
export type Status = 'pending' | 'confirmed' | 'completed' | 'cancelled'
export type Payment = 'due' | 'paid' | 'refunded' | 'void'

export type Doctor = {
  id: string
  name: string
  specialty: string
  qualifications: string
  experience: number
  fee: number
  days: number[]
  slots: string[]
  languages: string[]
  photo?: string
  cutout?: string
  bio: string
  focus: string[]
  active: boolean
}
export type Patient = { name: string; phone: string; email: string; age: number; reason: string }
export type Appointment = {
  id: string
  doctorId: string
  type: VisitType
  date: string
  time: string
  patient: Patient
  status: Status
  payment: Payment
  fee: number
  createdAt: string
  source: 'sample' | 'website'
}
export type Message = { id: string; name: string; contact: string; text: string; at: string }
export type State = {
  doctors: Doctor[]
  appointments: Appointment[]
  messages: Message[]
  subscribers: string[]
  seededFrom: string
  seededTo: string
  /** Shared database only: slots taken by other people, as doctor|date|time. */
  busy?: Set<string>
  /** Shared database only: an admin is signed in. */
  admin?: boolean
  /** Shared database only: the last refresh failed. */
  offline?: boolean
}
export type Slot = { time: string; state: 'open' | 'booked' | 'past' }

export const VISIT: Record<VisitType, { label: string; short: string; note: string }> = {
  clinic: { label: 'In-clinic consultation', short: 'In clinic', note: 'Meet your doctor at our Koregaon Park clinic. Allow 30 minutes.' },
  video: { label: 'Video consultation', short: 'Video', note: 'Speak from home. Best for reports, advice and early questions.' },
  followup: { label: 'Follow-up consultation', short: 'Follow-up', note: 'For patients seen in the last 30 days, at 60% of the usual fee.' },
}
export const STATUS: Record<Status, string> = { pending: 'Pending', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' }
export const PAYMENT: Record<Payment, string> = { due: 'Due at visit', paid: 'Paid', refunded: 'Refunded', void: 'Nothing due' }
