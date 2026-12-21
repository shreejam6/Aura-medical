import type { Doctor } from '../lib/types'

/** Half-hour slots from `from` up to (not including) `to`. */
export const range = (from: string, to: string) => {
  const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
  const out: string[] = []
  for (let t = mins(from); t < mins(to); t += 30) out.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`)
  return out
}
export const ALL_SLOTS = range('09:00', '20:30')

export const SPECIALTIES: { name: string; plain: string; summary: string; treats: string[] }[] = [
  { name: 'General Physician', plain: 'Everyday and family health', summary: 'The right first stop when you are unwell or unsure who to see. We treat what we can and refer only when it helps.', treats: ['Fever and infections', 'Diabetes and thyroid care', 'Annual health checks', 'Fatigue and sleep'] },
  { name: 'Cardiologist', plain: 'Heart and blood pressure', summary: 'Heart care that starts with a conversation, then only the tests you need, explained in plain language.', treats: ['Blood pressure control', 'Cholesterol review', 'Palpitations', 'Heart risk assessment'] },
  { name: 'Dermatologist', plain: 'Skin, hair and nails', summary: 'Evidence-led skin care for Indian skin and Pune weather, from acne to mole checks.', treats: ['Acne and scarring', 'Pigmentation', 'Hair fall', 'Eczema and allergy'] },
  { name: 'Orthopedic Specialist', plain: 'Bones, joints and movement', summary: 'We look at how you move and work before we talk about surgery. Most people never need it.', treats: ['Knee and shoulder pain', 'Back and neck strain', 'Sports injuries', 'Arthritis'] },
]

export const DOCTORS: Doctor[] = [
  {
    id: 'ananya-kulkarni', name: 'Dr. Ananya Kulkarni', specialty: 'General Physician', qualifications: 'MBBS, MD (General Medicine)', experience: 12, fee: 800,
    days: [1, 2, 3, 4, 5, 6], slots: [...range('09:00', '12:30'), ...range('16:00', '18:30')], languages: ['English', 'Marathi', 'Hindi'],
    photo: '/doctors/ananya.jpg', cutout: '/doctors/ananya-cut.webp',
    bio: 'Dr. Kulkarni looks after whole families, often three generations of the same one. She keeps notes on the small things, so you never have to start your story again.',
    focus: ['Preventive health', 'Diabetes and thyroid', 'Infections and fever', 'Family medicine'], active: true,
  },
  {
    id: 'aarav-mehta', name: 'Dr. Aarav Mehta', specialty: 'Cardiologist', qualifications: 'MBBS, MD, DM (Cardiology)', experience: 21, fee: 1500,
    days: [1, 2, 3, 4, 5], slots: [...range('10:00', '13:00'), ...range('17:00', '19:30')], languages: ['English', 'Hindi', 'Gujarati'],
    photo: '/doctors/aarav.jpg', cutout: '/doctors/aarav-cut.webp',
    bio: 'Dr. Mehta spends the first ten minutes of every visit listening. He draws what is happening in your heart on paper, and you take the drawing home.',
    focus: ['Preventive cardiology', 'Hypertension', 'Heart rhythm', 'Post-procedure care'], active: true,
  },
  {
    id: 'priya-sharma', name: 'Dr. Priya Sharma', specialty: 'Dermatologist', qualifications: 'MBBS, MD (Dermatology)', experience: 10, fee: 1200,
    days: [1, 2, 4, 5, 6], slots: [...range('11:00', '14:00'), ...range('16:30', '19:00')], languages: ['English', 'Hindi', 'Punjabi'],
    photo: '/doctors/priya.jpg', cutout: '/doctors/priya-cut.webp',
    bio: 'Dr. Sharma believes most skin routines are too long. Expect a short plan, honest timelines and a check-in to see what is working.',
    focus: ['Acne and scarring', 'Pigmentation', 'Hair and scalp', 'Skin cancer screening'], active: true,
  },
  {
    id: 'rohan-desai', name: 'Dr. Rohan Desai', specialty: 'Orthopedic Specialist', qualifications: 'MBBS, MS (Orthopedics)', experience: 16, fee: 1300,
    days: [1, 3, 4, 5, 6], slots: [...range('09:30', '13:00'), ...range('17:30', '20:00')], languages: ['English', 'Marathi', 'Hindi', 'Gujarati'],
    photo: '/doctors/rohan.jpg', cutout: '/doctors/rohan-cut.webp',
    bio: 'A weekend trail runner himself, Dr. Desai treats athletes and desk workers alike. He tries the least invasive option first, every time.',
    focus: ['Knee and hip', 'Sports injuries', 'Spine and posture', 'Joint replacement'], active: true,
  },
]
