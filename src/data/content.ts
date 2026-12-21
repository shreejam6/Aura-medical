export const CLINIC = {
  name: 'Aura Medical & Wellness',
  address: ['Level 3, Meridian House', 'North Main Road, Koregaon Park', 'Pune, Maharashtra 411001'],
  hours: [['Monday to Friday', '9:00 AM to 8:00 PM'], ['Saturday', '9:00 AM to 8:00 PM'], ['Sunday', 'Closed']],
  phone: '+91 20 0000 1100',
  email: 'care@aura-medical.example',
  mapEmbed: 'https://www.google.com/maps?q=Koregaon%20Park%2C%20Pune&z=15&output=embed',
  mapLink: 'https://www.google.com/maps/search/?api=1&query=Koregaon%20Park%2C%20Pune',
}

export const FAQS = [
  ['How do I book an appointment?', 'Choose Book appointment, pick a specialty and doctor, then a date and time. It takes about a minute and you get an appointment ID straight away.'],
  ['Can I cancel?', 'Yes. Open Track booking, enter your appointment ID and mobile number, and choose Cancel appointment. The slot goes back to other patients immediately.'],
  ['Do I pay online?', 'No. You pay at the clinic, or before the call starts for a video consultation. The fee you see while booking is the fee you pay.'],
  ['What counts as a follow-up?', 'A visit with the same doctor within 30 days about the same concern. Follow-ups cost 60% of the usual consultation fee.'],
  ['What should I bring?', 'Recent reports, a list of medicines you take, and a photo ID. If you don’t have reports, come anyway.'],
  ['Which languages do you speak?', 'All our doctors speak English and Hindi. Marathi, Gujarati and Punjabi are available with specific doctors, listed on their profiles.'],
] as const

export const TESTIMONIALS = [
  { quote: 'I booked at 11 at night, walked in at 9:30 and was back at my desk by 10:15. Nobody asked me to fill the same form twice.', name: 'Meenal', who: 'Sample patient, Kalyani Nagar', about: 'General Physician visit' },
  { quote: 'He drew my heart on a sheet of paper and explained each number in my report. My father finally takes his tablets.', name: 'Rajiv', who: 'Sample patient, Baner', about: 'Cardiology visit' },
  { quote: 'I expected a bag full of creams. I got two products, a photo to compare against, and a date to come back.', name: 'Sana', who: 'Sample patient, Wanowrie', about: 'Dermatology visit' },
  { quote: 'I was sure I needed surgery. Eight weeks of exercises later I ran the Pune half marathon.', name: 'Aniket', who: 'Sample patient, Kothrud', about: 'Orthopedic visit' },
]

export type Article = { slug: string; title: string; summary: string; topic: string; minutes: number; art: 'pulse' | 'layers' | 'joint' | 'list'; body: [string, string[]][] }
export const ARTICLES: Article[] = [
  { slug: 'know-your-blood-pressure', title: 'Know your blood pressure before you need to', summary: 'High blood pressure rarely feels like anything. Here is how to take a reading at home that your doctor can use.', topic: 'Heart', minutes: 3, art: 'pulse', body: [
    ['Why it hides', ['Most people with high blood pressure feel completely well. That is why it is usually found during a routine check, and why adults benefit from having it measured regularly even without symptoms.', 'How often depends on your age, family history and earlier readings, so ask your doctor what makes sense for you.']],
    ['How to take a good reading', ['Sit quietly for five minutes first, with your back supported and both feet on the floor. Rest your arm at heart level and avoid talking.', 'Skip tea, coffee, exercise and smoking for half an hour before. Take two readings a minute apart and write down both.']],
    ['What to bring to your visit', ['A week of readings, morning and evening, tells your doctor far more than one number on the day. Note the time and any medicines you took.', 'A single high reading is not a diagnosis. Several of them are a good reason to book a visit.']],
  ] },
  { slug: 'sunscreen-in-the-monsoon', title: 'Yes, you need sunscreen in the monsoon', summary: 'Clouds block light better than they block UV. A short guide for Pune’s wettest months.', topic: 'Skin', minutes: 2, art: 'layers', body: [
    ['Clouds are not shade', ['A good share of ultraviolet light passes through cloud cover, so skin can tan and pigment on days that feel dull.', 'If you are treating pigmentation, daily protection matters as much as the treatment itself.']],
    ['Choosing one you will wear', ['Look for broad-spectrum protection with SPF 30 or higher. In humid weather, gel and fluid textures sit better than heavy creams.', 'The best sunscreen is the one you are happy to put on every morning.']],
    ['How much, how often', ['Use about two finger-lengths for the face and neck. Reapply every two hours outdoors, and after getting wet.', 'If a product stings or brings out a rash, stop using it and ask a dermatologist.']],
  ] },
  { slug: 'desk-day-back-pain', title: 'What eight hours at a desk does to your back', summary: 'The problem is less how you sit and more how long you stay there.', topic: 'Joints', minutes: 3, art: 'joint', body: [
    ['Stillness is the strain', ['No single posture is perfect. Holding any position for hours tires the same muscles, and tired muscles ache.', 'Standing up for a minute or two every half hour helps more than an expensive chair you never leave.']],
    ['Three easy adjustments', ['Raise your screen so the top is near eye level. Keep your elbows close to your sides. Let your feet rest flat on the floor.', 'If you work on a laptop, a separate keyboard makes all three possible.']],
    ['When to see someone', ['Most back pain settles within a few weeks with gentle movement. Book a visit if it lasts longer, wakes you at night or travels down a leg.', 'Get urgent help for new numbness around the groin, leg weakness, or trouble controlling your bladder or bowels.']],
  ] },
  { slug: 'first-visit-checklist', title: 'A five-minute checklist for your first visit', summary: 'A little preparation gives you more time to talk about what matters.', topic: 'Everyday health', minutes: 2, art: 'list', body: [
    ['Write down three things', ['What is bothering you, when it started, and what you most want answered. Say the third one first.', 'It is easy to forget a question once you are in the room, so keep the list in your hand.']],
    ['Gather what you have', ['Bring recent reports, a photo of every medicine strip you use, and any allergies you know of. Include supplements and home remedies.', 'If a family member knows your history better than you do, bring them along.']],
    ['Before you leave', ['Repeat the plan back in your own words. Ask what should improve, by when, and what to do if it doesn’t.', 'That one question prevents most confused phone calls later.']],
  ] },
]
