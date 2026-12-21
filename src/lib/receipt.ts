import { CLINIC } from '../data/content'
import { fmtLong, fmtPhone, fmtTime, inr } from './dates'
import { PAYMENT, STATUS, VISIT, type Appointment, type Doctor } from './types'

/** Builds the PDF in the browser. Nothing is uploaded. */
export const downloadReceipt = async (a: Appointment, doc: Doctor) => {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ unit: 'mm', format: 'a5' })
  const W = 148
  const navy: [number, number, number] = [11, 31, 68]
  const muted: [number, number, number] = [77, 95, 125]
  const put = (s: string, x: number, y: number, size = 10, color = navy, bold = false, align: 'left' | 'right' = 'left') => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(...color).text(s, x, y, { align })
  }
  pdf.setFillColor(...navy).rect(0, 0, W, 38, 'F')
  put('Aura', 14, 18, 22, [255, 255, 255], true)
  put('Medical & Wellness, Pune', 14, 26, 10, [200, 225, 246])
  put('Appointment receipt', W - 14, 18, 12, [255, 255, 255], true, 'right')
  put(a.id, W - 14, 26, 11, [44, 196, 181], true, 'right')

  put(`${fmtLong(a.date)}, ${fmtTime(a.time)}`, 14, 52, 15, navy, true)
  put(VISIT[a.type].label, 14, 59, 10, muted)

  const rows: [string, string][] = [
    ['Doctor', doc.name],
    ['Specialty', doc.specialty],
    ['Patient', `${a.patient.name}, ${a.patient.age}`],
    ['Mobile', `+91 ${fmtPhone(a.patient.phone)}`],
    ['Status', STATUS[a.status]],
    ['Payment', PAYMENT[a.payment]],
  ]
  rows.forEach(([k, v], i) => {
    const y = 72 + i * 10
    put(k, 14, y, 10, muted)
    put(pdf.splitTextToSize(v, 80)[0], W - 14, y, 10, navy, true, 'right')
    pdf.setDrawColor(216, 228, 239).setLineWidth(0.2).line(14, y + 3.6, W - 14, y + 3.6)
  })
  pdf.setFillColor(227, 240, 251).roundedRect(14, 134, W - 28, 18, 3, 3, 'F')
  put('Consultation fee', 20, 145, 11)
  put(inr(a.fee).replace('₹', 'INR '), W - 20, 145, 14, navy, true, 'right')
  if (a.type !== 'video') put(CLINIC.address.join(', '), 14, 164, 8.5, muted)
  put(a.type === 'video' ? 'Have your recent reports and a photo ID ready before the call.' : 'Please arrive 10 minutes early with recent reports and a photo ID.', 14, 170, 8.5, muted)
  put('Demo receipt from a fictional clinic. Not valid for medical or tax use.', 14, 200, 8, [185, 50, 42], true)
  pdf.save(`Aura-${a.id}.pdf`)
}

export const whatsappText = (a: Appointment, doc: Doctor) =>
  [
    `Hello ${a.patient.name.split(' ')[0]}, your Aura appointment is booked.`,
    '',
    `*${fmtLong(a.date)}, ${fmtTime(a.time)}*`,
    `${doc.name}, ${doc.specialty}`,
    VISIT[a.type].label,
    `Appointment ID: ${a.id}`,
    `Fee: ${inr(a.fee)} (${PAYMENT[a.payment].toLowerCase()})`,
    '',
    'Demo message from a fictional clinic.',
  ].join('\n')
