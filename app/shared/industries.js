// Industry packs — the copy, services, hours, FAQs and agent behaviour that
// the builder uses to write a business profile. Each pack is a plain data
// object so it can be shipped to the client and used by both the chat
// engine and the site generator.

export const INDUSTRIES = {
  dental: {
    id: 'dental',
    label: 'Dental',
    aliases: ['dental', 'dentist', 'orthodont', 'orthodontist', 'teeth', 'smile'],
    taglines: [
      'Gentle dental care that fits your life',
      'A healthy smile starts with a calm first visit',
    ],
    blurb:
      'A friendly dental practice offering checkups, cleanings, and the treatment your smile needs — with clear pricing and no surprises.',
    about: [
      'We built this practice around one idea: going to the dentist should not be stressful. From the first call to the final polish, everything is explained before it happens.',
      'Our team keeps appointments on time, records in one place, and your treatment plan in plain language. You leave knowing what was done and what comes next.',
    ],
    services: [
      { name: 'Dental checkup', desc: 'Exam, X-rays and a plan you can actually follow.', duration: '45 min' },
      { name: 'Teeth cleaning', desc: 'Gentle polish and floss, finished in one visit.', duration: '30 min' },
      { name: 'Whitening', desc: 'Brighter teeth in a single session.', duration: '60 min' },
      { name: 'Emergency visit', desc: 'Same-day help when something hurts.', duration: '30 min' },
    ],
    hours: [
      { d: 'Monday', h: '8:00 – 17:00' },
      { d: 'Tuesday', h: '8:00 – 17:00' },
      { d: 'Wednesday', h: '8:00 – 17:00' },
      { d: 'Thursday', h: '8:00 – 17:00' },
      { d: 'Friday', h: '8:00 – 14:00' },
    ],
    trust: ['Same-week appointments', 'Transparent pricing', 'Gentle, needle-aware care', 'Most insurance accepted'],
    stats: [
      { value: '4.9', label: 'Average patient rating' },
      { value: '18k+', label: 'Visits completed' },
      { value: 'Same day', label: 'Emergency slots' },
    ],
    testimonials: [
      { quote: 'First dentist in years I was not nervous about. Everything was explained before it started.', name: 'Dana R.', detail: 'Patient since 2021' },
      { quote: 'Booked on the phone in under a minute and seen the same week. That never happens.', name: 'Marcus T.', detail: 'Cleaning' },
      { quote: 'The pricing sheet was clear. No surprise line items at the end.', name: 'Priya S.', detail: 'Family of four' },
    ],
    faqs: [
      { q: 'Do you take new patients?', a: 'Yes. We keep a few same-week slots open for new patients, and we will help you transfer records from your last practice.' },
      { q: 'What does a cleaning cost?', a: 'Most cleanings are covered by insurance. We quote the out-of-pocket price before your appointment so there are no surprises.' },
      { q: 'Do you see emergencies?', a: 'We hold same-day emergency slots. Call us and we will tell you the earliest time we can see you.' },
      { q: 'How long does a first visit take?', a: 'About 45 minutes, including exam and X-rays. We will tell you if you need a second visit before you leave.' },
    ],
    agentJobs: ['Book checkups and cleanings', 'Answer questions about treatments and pricing', 'Handle urgent dental pain', 'Send reminders before appointments'],
    agentGreeting:
      'Thanks for calling {name}. This is the front desk — are you looking to book a visit, or do you have a question we can answer?',
    agentFaqs: [
      { q: 'Do you take new patients?', a: 'Yes. We keep same-week availability for new patients.' },
      { q: 'Do you see emergencies?', a: 'Yes. We hold same-day emergency slots for urgent pain.' },
      { q: 'What are your hours?', a: 'We are open Monday to Thursday from 8 to 5, and Friday until 2.' },
    ],
  },

  salon: {
    id: 'salon',
    label: 'Salon',
    aliases: ['salon', 'hair', 'hairdresser', 'barber', 'nails', 'beauty'],
    taglines: [
      'A cut that suits your life, not the other way round',
      'Good hair days, on a schedule that works',
    ],
    blurb:
      'A salon for cuts, colour and styling — with honest advice, a calm chair, and appointments that start on time.',
    about: [
      'We keep the chair count low on purpose. It means your stylist is not rushing between clients, and your appointment feels like it belongs to you.',
      'Come in for a consultation if you are not sure. We will show you options, price each one honestly, and never push a treatment you do not need.',
    ],
    services: [
      { name: 'Cut and finish', desc: 'Wash, cut and style, finished to go.', duration: '45 min' },
      { name: 'Full colour', desc: 'Single-process colour with a gloss finish.', duration: '120 min' },
      { name: 'Balayage', desc: 'Hand-painted lightening for a natural grow-out.', duration: '180 min' },
      { name: 'Blowout', desc: 'Wash and styled for your next event.', duration: '30 min' },
    ],
    hours: [
      { d: 'Monday', h: '9:00 – 18:00' },
      { d: 'Tuesday', h: '9:00 – 18:00' },
      { d: 'Wednesday', h: '9:00 – 18:00' },
      { d: 'Thursday', h: '9:00 – 20:00' },
      { d: 'Friday', h: '9:00 – 18:00' },
      { d: 'Saturday', h: '9:00 – 16:00' },
    ],
    trust: ['Consultations included', 'No surprise pricing', 'Wheelchair accessible', 'Products we actually use'],
    stats: [
      { value: '4.9', label: 'Average rating' },
      { value: '12', label: 'Stylists on the floor' },
      { value: 'Same week', label: 'Typical wait' },
    ],
    testimonials: [
      { quote: 'I asked for a photo on my phone and she nailed it. Not once did she push a treatment.', name: 'Elena M.', detail: 'Colour client' },
      { quote: 'Booked at 9:15, in the chair at 9:15. That alone keeps me coming back.', name: 'Tasha R.', detail: 'Cut every six weeks' },
      { quote: 'The consultation saved me from a colour I did not want.', name: 'Nina K.', detail: 'First visit' },
    ],
    faqs: [
      { q: 'Do I need a consultation?', a: 'For a new colour or a big change, yes. It is free and takes about ten minutes.' },
      { q: 'How far ahead should I book?', a: 'Usually a week for cuts and two weeks for colour. We keep a few same-week slots for regulars.' },
      { q: 'Can I bring my own products?', a: 'You can bring the product you like. We will tell you how to use it at home.' },
      { q: 'Do you do children’s cuts?', a: 'Yes, for under twelves. Book at a quieter time and mention it when you call.' },
    ],
    agentJobs: ['Book cuts, colour and treatments', 'Answer questions about services and prices', 'Offer consultations', 'Handle waitlist and cancellations'],
    agentGreeting:
      'Thanks for calling {name}. Are you looking to book an appointment, or would you like to ask about a service first?',
    agentFaqs: [
      { q: 'How far ahead should I book?', a: 'A week for cuts, two weeks for colour.' },
      { q: 'Do you do consultations?', a: 'Yes, consultations are free and take about ten minutes.' },
      { q: 'What are your hours?', a: 'We are open Monday to Saturday, and until 8 on Thursday.' },
    ],
  },

  law: {
    id: 'law',
    label: 'Law firm',
    aliases: ['law', 'lawyer', 'attorney', 'legal', 'solicitor'],
    taglines: [
      'Straight answers for the decisions that matter',
      'Clear legal guidance, without the runaround',
    ],
    blurb:
      'A law firm for individuals and small businesses — plain-language advice, fixed fees where we can, and a straight answer about whether you need us.',
    about: [
      'Most people call a lawyer because something feels unclear. Our job is to make it clear: what the options are, what each one costs, and what we would do if it were our situation.',
      'We work on a fixed-fee basis wherever the scope allows it, and we tell you the fee before the work starts. You will always know what you owe.',
    ],
    services: [
      { name: 'Initial consultation', desc: 'Thirty minutes to understand your situation.', duration: '30 min' },
      { name: 'Contract review', desc: 'Plain-language review before you sign.', duration: '3–5 days' },
      { name: 'Estate planning', desc: 'Wills, powers of attorney and next steps.', duration: '2 weeks' },
      { name: 'Small business counsel', desc: 'Ongoing advice for founders and teams.', duration: 'Monthly' },
    ],
    hours: [
      { d: 'Monday', h: '9:00 – 18:00' },
      { d: 'Tuesday', h: '9:00 – 18:00' },
      { d: 'Wednesday', h: '9:00 – 18:00' },
      { d: 'Thursday', h: '9:00 – 18:00' },
      { d: 'Friday', h: '9:00 – 16:00' },
    ],
    trust: ['Fixed fees where possible', 'Plain-language advice', 'Confidential from the first call', 'Partner-led, never outsourced'],
    stats: [
      { value: '20+', label: 'Years in practice' },
      { value: '500+', label: 'Matters handled' },
      { value: '<24h', label: 'Typical reply time' },
    ],
    testimonials: [
      { quote: 'They told me in ten minutes that I did not need a lawyer. Then charged me nothing for the call.', name: 'Robert L.', detail: 'Contract review' },
      { quote: 'First time I understood what I was signing. The fee was exactly what was quoted.', name: 'Helen C.', detail: 'Estate planning' },
      { quote: 'Responsive, direct and genuinely kind. That combination is rare.', name: 'Aisha B.', detail: 'Business client' },
    ],
    faqs: [
      { q: 'How much does a consultation cost?', a: 'The first thirty minutes are free. After that, most matters have a fixed fee we quote before work starts.' },
      { q: 'Will my matter be confidential?', a: 'Yes. Everything you tell us is confidential, and we will tell you who on the team sees your file.' },
      { q: 'Do you take urgent matters?', a: 'Yes. Call us and say it is urgent — we will find time the same day.' },
      { q: 'Can I work remotely?', a: 'Yes. Most consultations happen by video or phone, and documents can be signed electronically.' },
    ],
    agentJobs: ['Answer general questions about services', 'Book consultations', 'Collect conflict-check details', 'Flag urgent matters for a lawyer'],
    agentGreeting:
      'You have reached {name}. I am the front desk. I can answer questions about our services or book you a consultation — which would be more helpful?',
    agentFaqs: [
      { q: 'How much does a consultation cost?', a: 'The first thirty minutes are free.' },
      { q: 'Do you handle urgent matters?', a: 'Yes — call and tell us it is urgent, and we will find time the same day.' },
      { q: 'What are your hours?', a: 'Monday to Thursday 9 to 6, and Friday until 4.' },
    ],
  },

  medspa: {
    id: 'medspa',
    label: 'Med spa',
    aliases: ['med spa', 'medspa', 'aesthetics', 'aesthetic', 'clinic', 'laser', 'botox', 'skin'],
    taglines: [
      'Results you can see, care you can trust',
      'Modern treatments, explained before you start',
    ],
    blurb:
      'A medical spa for skin, injectables and body treatments — with a clinician on site, honest advice, and a plan you can budget for.',
    about: [
      'Every treatment starts with a consultation, because the right plan depends on your skin and your goals, not a package we sell on the day.',
      'Our medical director reviews every protocol, and we will tell you when a treatment is not worth your money.',
    ],
    services: [
      { name: 'Signature facial', desc: 'Deep cleanse, peel and hydration tailored to your skin.', duration: '60 min' },
      { name: 'Botox consultation', desc: 'Clinician-led review with a written plan.', duration: '30 min' },
      { name: 'Laser resurfacing', desc: 'Even tone and texture over a short course.', duration: '45 min' },
      { name: 'Body contouring', desc: 'Non-invasive sculpting with no downtime.', duration: '50 min' },
    ],
    hours: [
      { d: 'Tuesday', h: '10:00 – 19:00' },
      { d: 'Wednesday', h: '10:00 – 19:00' },
      { d: 'Thursday', h: '10:00 – 19:00' },
      { d: 'Friday', h: '10:00 – 19:00' },
      { d: 'Saturday', h: '9:00 – 15:00' },
    ],
    trust: ['Clinician-led consultations', 'No pressure, no packages', 'Medical-grade products', 'Private treatment rooms'],
    stats: [
      { value: '4.9', label: 'Average rating' },
      { value: '6k+', label: 'Treatments' },
      { value: 'Free', label: 'First consultation' },
    ],
    testimonials: [
      { quote: 'They talked me out of a treatment. That is when I knew I would come back.', name: 'Claire D.', detail: 'Facials' },
      { quote: 'The consultation was thorough and the price was exactly what I was quoted.', name: 'Jae H.', detail: 'Laser' },
      { quote: 'Private, calm and never rushed. The whole thing felt considered.', name: 'Sofia V.', detail: 'Body contouring' },
    ],
    faqs: [
      { q: 'Is the consultation really free?', a: 'Yes. It is with a clinician, not a salesperson, and there is no obligation to book.' },
      { q: 'How many sessions will I need?', a: 'It depends on the treatment and your goals. We will give you a realistic number and a cost range up front.' },
      { q: 'Can I work the day after a treatment?', a: 'Most clients can. We will tell you exactly what to expect for the treatment you book.' },
      { q: 'Do you offer memberships?', a: 'No. We price every treatment individually so you only pay for what you use.' },
    ],
    agentJobs: ['Book consultations and treatments', 'Answer questions about procedures and downtime', 'Collect intake details before the visit', 'Handle cancellations and waitlist'],
    agentGreeting:
      'Hello, you have reached {name}. Would you like to book a consultation, or do you have a question about one of our treatments?',
    agentFaqs: [
      { q: 'Is the consultation free?', a: 'Yes — with a clinician, and with no obligation to book.' },
      { q: 'How many sessions will I need?', a: 'It varies; we will give you a realistic number and cost range after your consultation.' },
      { q: 'What are your hours?', a: 'Tuesday to Friday 10 to 7, and Saturday 9 to 3.' },
    ],
  },

  restaurant: {
    id: 'restaurant',
    label: 'Restaurant',
    aliases: ['restaurant', 'cafe', 'café', 'bistro', 'diner', 'bar', 'pizzeria', 'kitchen', 'eatery'],
    taglines: [
      'A neighbourhood table worth the walk',
      'Good cooking, generous plates, no rush',
    ],
    blurb:
      'A neighbourhood restaurant serving seasonal plates, a short and changing menu, and a room that stays comfortable late into the evening.',
    about: [
      'The menu changes with what is good that week. Everything is written on the board each morning, so ask us — the kitchen would rather talk than hide behind a list.',
      'We cook simply and season properly. Reservations open thirty days ahead and we keep a few seats for walk-ins every night.',
    ],
    services: [
      { name: 'Dinner', desc: 'Three courses from the seasonal menu.', duration: '90 min' },
      { name: 'Lunch', desc: 'Smaller plates, weekdays from noon.', duration: '60 min' },
      { name: 'Tasting menu', desc: 'The kitchen’s full expression. Book ahead.', duration: '2.5 hrs' },
      { name: 'Private dining', desc: 'Up to twenty guests, with a set menu.', duration: 'Evenings' },
    ],
    hours: [
      { d: 'Tuesday', h: '17:00 – 22:00' },
      { d: 'Wednesday', h: '17:00 – 22:00' },
      { d: 'Thursday', h: '17:00 – 22:00' },
      { d: 'Friday', h: '12:00 – 23:00' },
      { d: 'Saturday', h: '12:00 – 23:00' },
      { d: 'Sunday', h: '12:00 – 21:00' },
    ],
    trust: ['Seasonal menu', 'Walk-ins welcome', 'Private dining', 'Local suppliers'],
    stats: [
      { value: '4.8', label: 'Average rating' },
      { value: '30+', label: 'Local suppliers' },
      { value: 'Nightly', label: 'Live kitchen' },
    ],
    testimonials: [
      { quote: 'The best table in the neighbourhood. They never make you feel rushed.', name: 'Owen P.', detail: 'Regular' },
      { quote: 'We took a chance on a walk-in and got the best seat in the room.', name: 'Lucia F.', detail: 'First visit' },
      { quote: 'They changed the menu for my allergy without making it a whole thing.', name: 'Devon A.', detail: 'Birthday dinner' },
    ],
    faqs: [
      { q: 'Do I need a reservation?', a: 'For dinner, yes — we fill up. We always keep a few seats for walk-ins, especially on Sunday.' },
      { q: 'Can you handle allergies?', a: 'Tell us when you book and we will walk you through what the kitchen can do safely.' },
      { q: 'Do you do large groups?', a: 'Yes, up to twenty for private dining. Call us and we will build a menu with you.' },
      { q: 'Do you offer takeaway?', a: 'Yes — collect from the counter, or order ahead and skip the queue.' },
    ],
    agentJobs: ['Take reservations', 'Answer questions about the menu and dietary needs', 'Book private dining', 'Handle large-group enquiries'],
    agentGreeting:
      'Hello, {name} speaking. Would you like to book a table, or ask about the menu?',
    agentFaqs: [
      { q: 'Do I need a reservation?', a: 'For dinner, yes. We keep a few seats for walk-ins every night.' },
      { q: 'Can you handle allergies?', a: 'Tell us when you book and we will explain what the kitchen can do safely.' },
      { q: 'What are your hours?', a: 'Tuesday to Thursday 5 to 10, Friday and Saturday from noon, Sunday noon to 9.' },
    ],
  },

  vet: {
    id: 'vet',
    label: 'Veterinary',
    aliases: ['vet', 'veterinary', 'animal', 'pet', 'clinic', 'paws'],
    taglines: [
      'Calm, kind care for the animals you love',
      'Vet care where the animal comes first',
    ],
    blurb:
      'A veterinary practice for dogs, cats and small animals — with fear-free appointments, transparent costs, and a team that handles emergencies.',
    about: [
      'Many pets are frightened of the vet. We built the practice around that: separate waiting areas, treats at every step, and as much time as your animal needs.',
      'We will always give you a cost estimate before we start, and we will call you if anything changes.',
    ],
    services: [
      { name: 'Wellness exam', desc: 'Head-to-tail check with a clear plan.', duration: '30 min' },
      { name: 'Vaccinations', desc: 'Core vaccines and a health record.', duration: '20 min' },
      { name: 'Dental cleaning', desc: 'Scale and polish under anaesthesia.', duration: 'Half day' },
      { name: 'Emergency care', desc: 'Same-day triage for urgent symptoms.', duration: 'Varies' },
    ],
    hours: [
      { d: 'Monday', h: '8:00 – 18:00' },
      { d: 'Tuesday', h: '8:00 – 18:00' },
      { d: 'Wednesday', h: '8:00 – 18:00' },
      { d: 'Thursday', h: '8:00 – 18:00' },
      { d: 'Friday', h: '8:00 – 18:00' },
      { d: 'Saturday', h: '9:00 – 13:00' },
    ],
    trust: ['Fear-free handling', 'Cost estimates up front', 'Same-day emergencies', 'Separate cat waiting area'],
    stats: [
      { value: '4.9', label: 'Average rating' },
      { value: '10k+', label: 'Patients' },
      { value: 'Same day', label: 'Emergency triage' },
    ],
    testimonials: [
      { quote: 'My dog now walks in without panic. That is worth more than anything.', name: 'Grace W.', detail: 'Yearly client' },
      { quote: 'They called before starting and explained every option with a price.', name: 'Tom H.', detail: 'Dental visit' },
      { quote: 'Got us in the same afternoon when our puppy was hurt.', name: 'Sofia N.', detail: 'Emergency' },
    ],
    faqs: [
      { q: 'Do you see emergencies?', a: 'Yes. We triage emergencies the same day — call us and say it is urgent.' },
      { q: 'How much will my visit cost?', a: 'We give you an estimate before we start, and we call if that changes.' },
      { q: 'Do you treat cats?', a: 'Yes, with a separate waiting area away from the dogs.' },
      { q: 'Should I bring my pet in for a checkup if they seem fine?', a: 'Yes. Annual exams catch things early, and ours include the vaccines and advice for the year ahead.' },
    ],
    agentJobs: ['Book wellness and vaccine appointments', 'Route emergencies with priority', 'Answer questions about parasite prevention', 'Handle repeat prescriptions'],
    agentGreeting:
      'Thanks for calling {name}. Is your pet due for a visit, or do you need help with something urgent?',
    agentFaqs: [
      { q: 'Do you see emergencies?', a: 'Yes — we triage emergencies the same day.' },
      { q: 'How much will my visit cost?', a: 'We give you an estimate before we start.' },
      { q: 'What are your hours?', a: 'Monday to Friday 8 to 6, and Saturday morning until 1.' },
    ],
  },

  hvac: {
    id: 'hvac',
    label: 'HVAC',
    aliases: ['hvac', 'heating', 'cooling', 'air conditioning', 'plumbing', 'furnace', 'boiler', 'duct'],
    taglines: [
      'Comfort you can count on, all year round',
      'Fast, honest heating and cooling repairs',
    ],
    blurb:
      'A heating and cooling company for homes and small businesses — same-day emergency service, fixed pricing before we start, and technicians who explain the fix.',
    about: [
      'HVAC problems do not wait for business hours. We run a same-day emergency line, and you will speak to a technician, not a call centre.',
      'We diagnose first and quote before we start work. No surprise line items at the end of the job, and no pressure to replace what still works.',
    ],
    services: [
      { name: 'Emergency repair', desc: 'Same-day help when the heat or cooling stops.', duration: 'Same day' },
      { name: 'Furnace tune-up', desc: 'Safety check, cleaning and efficiency test.', duration: '90 min' },
      { name: 'AC installation', desc: 'Right-sized equipment, installed and tested.', duration: '1 day' },
      { name: 'Duct and filter service', desc: 'Cleaner air, lower bills.', duration: '2 hrs' },
    ],
    hours: [
      { d: 'Monday', h: '7:00 – 18:00' },
      { d: 'Tuesday', h: '7:00 – 18:00' },
      { d: 'Wednesday', h: '7:00 – 18:00' },
      { d: 'Thursday', h: '7:00 – 18:00' },
      { d: 'Friday', h: '7:00 – 18:00' },
      { d: 'Saturday', h: '8:00 – 14:00' },
      { d: 'Sunday', h: 'Emergency only' },
    ],
    trust: ['Same-day emergencies', 'Fixed price before we start', 'Licensed and insured', 'Workmanship guarantee'],
    stats: [
      { value: '24/7', label: 'Emergency line' },
      { value: '4.9', label: 'Average rating' },
      { value: 'Same day', label: 'Most repairs' },
    ],
    testimonials: [
      { quote: 'Called at eight in the morning, had heat by noon. The price was the price they quoted.', name: 'Carl W.', detail: 'Furnace repair' },
      { quote: 'They showed me the old part and explained why it failed. No sales pitch at all.', name: 'Beth N.', detail: 'AC service' },
      { quote: 'Second time booking. They do what they say and they show up.', name: 'Ravi P.', detail: 'Seasonal maintenance' },
    ],
    faqs: [
      { q: 'Do you offer emergency service?', a: 'Yes. Our emergency line is open 24/7, including Sundays, for homes without heating or cooling.' },
      { q: 'Do you quote before you start?', a: 'Always. You get a fixed price for the work before anything is dismantled, and we do not go over it.' },
      { q: 'How long does an installation take?', a: 'Most residential installations are done in a single day, including testing and cleanup.' },
      { q: 'Do you service commercial units?', a: 'Yes, we service small commercial systems on a scheduled maintenance plan.' },
    ],
    agentJobs: ['Book service and installation visits', 'Dispatch emergency calls with priority', 'Answer warranty and maintenance questions', 'Schedule seasonal tune-ups'],
    agentGreeting:
      'Thanks for calling {name}. Is this an emergency, or are you looking to book a service visit?',
    agentFaqs: [
      { q: 'Do you offer emergency service?', a: 'Yes — our line is open 24/7, including Sundays.' },
      { q: 'Do you quote before you start?', a: 'Always. Fixed price before we begin, and we do not go over it.' },
      { q: 'What are your hours?', a: 'Monday to Friday 7 to 6, Saturday 8 to 2, and emergency service Sundays.' },
    ],
  },

  gym: {
    id: 'gym',
    label: 'Gym',
    aliases: ['gym', 'fitness', 'studio', 'training', 'yoga', 'pilates', 'crossfit', 'classes'],
    taglines: [
      'A gym where people actually stay',
      'Train with people who know your name',
    ],
    blurb:
      'A members gym and studio with coached classes, small-group training, and an onboarding that gets you moving in your first week.',
    about: [
      'A gym full of equipment is easy. A gym where people keep showing up takes coaching. Our trainers know the members by name and adjust every program to where you actually are.',
      'Every membership includes a movement assessment and a plan, so you are never guessing what to do on the floor.',
    ],
    services: [
      { name: 'Membership', desc: 'Full gym access and unlimited classes.', duration: 'Monthly' },
      { name: 'Personal training', desc: 'One-to-one coaching and a written plan.', duration: '50 min' },
      { name: 'Small group', desc: 'Six people, one coach, real progression.', duration: '45 min' },
      { name: 'Movement assessment', desc: 'Included with every new membership.', duration: '45 min' },
    ],
    hours: [
      { d: 'Monday', h: '5:30 – 22:00' },
      { d: 'Tuesday', h: '5:30 – 22:00' },
      { d: 'Wednesday', h: '5:30 – 22:00' },
      { d: 'Thursday', h: '5:30 – 22:00' },
      { d: 'Friday', h: '5:30 – 21:00' },
      { d: 'Saturday', h: '7:00 – 18:00' },
      { d: 'Sunday', h: '8:00 – 16:00' },
    ],
    trust: ['Assessment included', 'Coached classes', 'No joining fee', 'Cancel any time'],
    stats: [
      { value: '4.9', label: 'Member rating' },
      { value: '40+', label: 'Classes a week' },
      { value: 'No fee', label: 'To join' },
    ],
    testimonials: [
      { quote: 'I had not set foot in a gym in ten years. The plan they wrote got me here twice a week.', name: 'Alex P.', detail: 'Member, 8 months' },
      { quote: 'The coaches correct you kindly and remember your goals.', name: 'Jordan S.', detail: 'Small group' },
      { quote: 'Classes fill up fast, but the waitlist moves and the trainers are worth it.', name: 'Mika D.', detail: 'Member, 2 years' },
    ],
    faqs: [
      { q: 'Is there a joining fee?', a: 'No. The first month is the only thing you pay, and you can cancel any time.' },
      { q: 'I am new to this. Is it intimidating?', a: 'Every new member starts with a movement assessment and a written plan, so you always know what to do.' },
      { q: 'What classes do you run?', a: 'Strength, conditioning, mobility and yoga, with more than forty sessions a week.' },
      { q: 'Can I freeze my membership?', a: 'Yes. You can freeze for up to three months a year from your account page.' },
    ],
    agentJobs: ['Book classes and personal training', 'Answer membership and pricing questions', 'Manage freezes and cancellations', 'Book the movement assessment'],
    agentGreeting:
      'Hi, you have reached {name}. Are you looking to join, or booking a class?',
    agentFaqs: [
      { q: 'Is there a joining fee?', a: 'No — the first month is the only payment.' },
      { q: 'I am new to this. Where do I start?', a: 'Every new member starts with a movement assessment and a written plan.' },
      { q: 'What are your hours?', a: 'Weekdays from 5:30 am to 10 pm, weekends from 7 am.' },
    ],
  },

  photographer: {
    id: 'photographer',
    label: 'Photographer',
    aliases: ['photographer', 'photography', 'photo', 'studio', 'portrait', 'wedding', 'shoot'],
    taglines: [
      'Pictures that still feel like you, years later',
      'Photographs with a point of view, not just an exposure',
    ],
    blurb:
      'A portrait and brand photography studio — thoughtful direction, careful lighting, and galleries you will want to print.',
    about: [
      'We shoot a small number of sessions a week on purpose. It means we can direct each one properly instead of rushing you through a set.',
      'Before the camera comes out, we talk about what you want the pictures to feel like. That conversation is most of the work.',
    ],
    services: [
      { name: 'Portrait session', desc: 'Studio or location, guided throughout.', duration: '60 min' },
      { name: 'Brand session', desc: 'Headshots and imagery for your business.', duration: '2 hrs' },
      { name: 'Event coverage', desc: 'Documentary style, full gallery delivered.', duration: 'By the hour' },
      { name: 'Printing and framing', desc: 'Archival prints, framed and ready to hang.', duration: '5–7 days' },
    ],
    hours: [
      { d: 'Tuesday', h: '10:00 – 18:00' },
      { d: 'Wednesday', h: '10:00 – 18:00' },
      { d: 'Thursday', h: '10:00 – 18:00' },
      { d: 'Friday', h: '10:00 – 20:00' },
      { d: 'Saturday', h: '9:00 – 17:00' },
    ],
    trust: ['Full gallery delivered', 'Printed on archival paper', 'Clear pricing upfront', 'Commercial usage rights'],
    stats: [
      { value: '500+', label: 'Sessions shot' },
      { value: '2 weeks', label: 'Gallery turnaround' },
      { value: '100%', label: 'Hand-edited' },
    ],
    testimonials: [
      { quote: 'The first session where I did not feel like I was being posed. The pictures are startlingly me.', name: 'Lena K.', detail: 'Portrait client' },
      { quote: 'Our headshots finally look like us. The team used two minutes of our time.', name: 'Diego S.', detail: 'Brand client' },
      { quote: 'Three hundred images and every one of them was worth keeping.', name: 'Hana T.', detail: 'Event client' },
    ],
    faqs: [
      { q: 'How long is a portrait session?', a: 'About an hour. We shoot a wide range so you have plenty of choices, and you see previews within a week.' },
      { q: 'When do we get our photos?', a: 'The full gallery lands within two weeks, edited by hand.' },
      { q: 'Do you travel for events?', a: 'Yes, within the region. Travel is quoted before we confirm.' },
      { q: 'Can we use the images commercially?', a: 'Yes, with the brand and commercial packages. Usage rights are written into the quote.' },
    ],
    agentJobs: ['Book portrait and brand sessions', 'Answer questions about packages and prints', 'Check availability for event dates', 'Handle rescheduling'],
    agentGreeting:
      'Hello, {name} here. Are you looking to book a session, or ask about a package?',
    agentFaqs: [
      { q: 'When do we get our photos?', a: 'The full edited gallery lands within two weeks.' },
      { q: 'How long is a portrait session?', a: 'About an hour, with previews within a week.' },
      { q: 'What are your hours?', a: 'Tuesday to Thursday 10 to 6, Friday until 8, Saturday 9 to 5.' },
    ],
  },

  nonprofit: {
    id: 'nonprofit',
    label: 'Nonprofit',
    aliases: ['nonprofit', 'non-profit', 'charity', 'charitable', 'foundation', 'fundraiser', 'ngo'],
    taglines: [
      'Every gift goes where you told us it goes',
      'Local work, funded by people who care',
    ],
    blurb:
      'A community nonprofit funding local programs — with clear budgets, open reporting, and a way for you to take part.',
    about: [
      'We publish every number we have: where each gift goes, what it costs to run, and what changed because of it. If a program did not work, we say so.',
      'You do not need to be wealthy to change something here. A few hours a month puts a young person through a course, keeps a food pantry stocked, or repairs a home.',
    ],
    services: [
      { name: 'Monthly giving', desc: 'Steady support that we can plan around.', duration: 'Monthly' },
      { name: 'One-time gift', desc: 'Goes to the program you choose.', duration: 'One time' },
      { name: 'Volunteer', desc: 'Give a few hours a month, on the ground.', duration: '3 hrs/month' },
      { name: 'Corporate giving', desc: 'Matched giving and payroll schemes.', duration: 'Annual' },
    ],
    hours: [
      { d: 'Monday', h: '9:00 – 17:00' },
      { d: 'Tuesday', h: '9:00 – 17:00' },
      { d: 'Wednesday', h: '9:00 – 17:00' },
      { d: 'Thursday', h: '9:00 – 17:00' },
      { d: 'Friday', h: '9:00 – 15:00' },
    ],
    trust: ['Open annual report', '88% to programs', 'Registered charity', 'No mailing list selling'],
    stats: [
      { value: '88%', label: 'To programs' },
      { value: '12k', label: 'People helped' },
      { value: '2011', label: 'Founded' },
    ],
    testimonials: [
      { quote: 'I asked where the money went and got an actual answer. That is why I give every month.', name: 'Marion D.', detail: 'Monthly donor' },
      { quote: 'The volunteers are the real thing. I have taught here for three years.', name: 'Kwame O.', detail: 'Volunteer' },
      { quote: 'They turned us away once and found us help somewhere else. I trust them completely.', name: 'Ada L.', detail: 'Program participant' },
    ],
    faqs: [
      { q: 'How much of my gift goes to the cause?', a: 'Eighty-eight cents in every dollar. The rest covers running the charity, and we publish those numbers too.' },
      { q: 'Can I volunteer instead of donating?', a: 'Yes, and we would love that. A few hours a month makes a direct difference on the ground.' },
      { q: 'Can my employer match my gift?', a: 'Often, yes. We can send you the details your payroll team needs.' },
      { q: 'Do you sell my details?', a: 'Never. We do not share or sell donor information.' },
    ],
    agentJobs: ['Take donations and recurring gift pledges', 'Sign up volunteers', 'Answer questions about programs and impact', 'Share the annual report on request'],
    agentGreeting:
      'Thank you for calling {name}. Would you like to make a gift, sign up to volunteer, or ask about our programs?',
    agentFaqs: [
      { q: 'How much of my gift goes to the cause?', a: 'Eighty-eight cents in every dollar goes to programs.' },
      { q: 'Can I volunteer instead?', a: 'Yes — a few hours a month makes a direct difference.' },
      { q: 'What are your hours?', a: 'Monday to Thursday 9 to 5, Friday until 3.' },
    ],
  },

  consultant: {
    id: 'consultant',
    label: 'Consulting',
    aliases: ['consultant', 'consulting', 'advisory', 'agency', 'studio', 'professional', 'business'],
    taglines: [
      'Clear thinking, then clear results',
      'Advice you can act on this quarter',
    ],
    blurb:
      'A consultancy for small teams — strategy, systems and hands-on implementation, delivered by people who do the work, not just the deck.',
    about: [
      'We work in short, concrete engagements: a problem, a plan, and a rollout with you. No discovery phase that outlasts the budget.',
      'Everything we leave behind is yours — the templates, the notes, the checklists. We are not trying to make ourselves indispensable.',
    ],
    services: [
      { name: 'Operations review', desc: 'A week inside your business, then a plan.', duration: '2 weeks' },
      { name: 'Systems setup', desc: 'Tools, automation and handover notes.', duration: '4 weeks' },
      { name: 'Team workshop', desc: 'A practical day for the whole team.', duration: '1 day' },
      { name: 'Ongoing advisory', desc: 'A few hours a month, on demand.', duration: 'Monthly' },
    ],
    hours: [
      { d: 'Monday', h: '9:00 – 18:00' },
      { d: 'Tuesday', h: '9:00 – 18:00' },
      { d: 'Wednesday', h: '9:00 – 18:00' },
      { d: 'Thursday', h: '9:00 – 18:00' },
      { d: 'Friday', h: '9:00 – 16:00' },
    ],
    trust: ['Fixed-scope engagements', 'You own the output', 'Senior people on every project', 'No lock-in contracts'],
    stats: [
      { value: '4.9', label: 'Client rating' },
      { value: '120+', label: 'Engagements' },
      { value: '2 wks', label: 'Typical first deliverable' },
    ],
    testimonials: [
      { quote: 'Two weeks in we had a plan we could actually run. Nothing was theoretical.', name: 'Marta G.', detail: 'Operations review' },
      { quote: 'They handed us everything, including the templates. No lock-in games.', name: 'Peter A.', detail: 'Systems setup' },
      { quote: 'The workshop changed how our team works. It was the cheapest decision we made.', name: 'Farah I.', detail: 'Team workshop' },
    ],
    faqs: [
      { q: 'How do engagements start?', a: 'With a short call. If we are not the right fit, we will say so and point you elsewhere.' },
      { q: 'Do we own the work?', a: 'Completely. The deliverables, templates and notes are yours to keep and use.' },
      { q: 'How long is a typical project?', a: 'Two to four weeks for most engagements, then we can stay on as advisors if that helps.' },
      { q: 'Do you work with early-stage teams?', a: 'Yes, if the scope is clear. We keep the first engagement small on purpose.' },
    ],
    agentJobs: ['Book discovery calls', 'Answer questions about scope and pricing', 'Send the capability overview', 'Qualify new enquiries'],
    agentGreeting:
      'Hello, {name}. Would you like to book a discovery call, or ask a question about how we work?',
    agentFaqs: [
      { q: 'How do engagements start?', a: 'With a short call. If we are not the right fit, we will say so.' },
      { q: 'Do we own the work?', a: 'Completely — deliverables, templates and notes are yours.' },
      { q: 'What are your hours?', a: 'Monday to Thursday 9 to 6, Friday until 4.' },
    ],
  },

  tech: {
    id: 'tech',
    label: 'Technology',
    aliases: ['tech', 'software', 'saas', 'startup', 'app', 'platform', 'ai', 'data'],
    taglines: [
      'Software that earns its place in the day',
      'Built for the work, not the demo',
    ],
    blurb:
      'A product team building tools people actually keep using — considered interfaces, honest limits, and a roadmap you can read.',
    about: [
      'We ship in small pieces and say what changed. No silent releases, no surprise pricing changes, no features that only exist in a launch post.',
      'The product is the documentation: every screen explains itself, every plan lists its limits, and support is a person who knows the code.',
    ],
    services: [
      { name: 'The product', desc: 'The full workspace, on every plan.', duration: 'Free to start' },
      { name: 'Import and setup', desc: 'We move your data and set the defaults.', duration: '1 week' },
      { name: 'Team rollout', desc: 'Seats, permissions and a short training call.', duration: '2 weeks' },
      { name: 'Custom work', desc: 'An integration or workflow we do not ship yet.', duration: 'Scoped' },
    ],
    hours: [
      { d: 'Monday', h: '9:00 – 18:00' },
      { d: 'Tuesday', h: '9:00 – 18:00' },
      { d: 'Wednesday', h: '9:00 – 18:00' },
      { d: 'Thursday', h: '9:00 – 18:00' },
      { d: 'Friday', h: '9:00 – 16:00' },
    ],
    trust: ['No lock-in', 'Data export on every plan', 'Human support', 'Published uptime'],
    stats: [
      { value: '99.98%', label: 'Uptime, last 12 months' },
      { value: '12k', label: 'Teams using it' },
      { value: '< 2h', label: 'Median support reply' },
    ],
    testimonials: [
      { quote: 'We replaced three tools with this and the team stopped complaining. That is the review.', name: 'Tomas L.', detail: 'Head of operations' },
      { quote: 'The export actually works. We tested it before we committed, and it is still true a year later.', name: 'Aisha K.', detail: 'CTO' },
      { quote: 'Support answered with the fix, not a link to the docs. Rare enough to mention.', name: 'Devon P.', detail: 'Team lead' },
    ],
    faqs: [
      { q: 'Can we export our data?', a: 'Yes, on every plan, in open formats. There is no export fee and no waiting period.' },
      { q: 'How does pricing work?', a: 'Per seat, billed monthly or yearly. Every plan page lists the limits in plain numbers.' },
      { q: 'Is there a free trial?', a: 'Yes, the full product for fourteen days, with no card required.' },
      { q: 'Where is the data stored?', a: 'In your region by default, with encryption at rest and in transit.' },
    ],
    agentJobs: ['Answer product and pricing questions', 'Book a demo', 'Send setup docs', 'Route bug reports'],
    agentGreeting:
      'Hi, {name}. Want a quick tour, or do you have a question about pricing or setup?',
    agentFaqs: [
      { q: 'Can we export our data?', a: 'Yes, on every plan, in open formats.' },
      { q: 'How does pricing work?', a: 'Per seat, monthly or yearly, with limits listed in plain numbers.' },
      { q: 'How do we start?', a: 'A fourteen-day trial, no card, and a demo if you want one.' },
    ],
  },

  studio: {
    id: 'studio',
    label: 'Studio',
    aliases: ['studio', 'architect', 'architecture', 'design', 'interior', 'furniture', 'maker', 'workshop'],
    taglines: [
      'Considered spaces, made to be lived in',
      'Drawn once, built properly',
    ],
    blurb:
      'A design studio for homes, interiors and furniture — working in a small number of projects at a time, from first sketch to the final fixture.',
    about: [
      'We take on a handful of projects a year so the drawings get the attention they need. The person you meet is the person who details the work.',
      'Materials are chosen early and priced before they are specified. If something is not possible at the budget, we say so at the sketch, not on site.',
    ],
    services: [
      { name: 'Full architecture', desc: 'Concept, planning and site oversight.', duration: '6–12 months' },
      { name: 'Interiors', desc: 'Layouts, joinery and finishes.', duration: '3–6 months' },
      { name: 'Furniture', desc: 'Pieces drawn for one room or a run.', duration: '8–16 weeks' },
      { name: 'Consultation', desc: 'A working session on your plans.', duration: '2 hours' },
    ],
    hours: [
      { d: 'Monday', h: '9:00 – 18:00' },
      { d: 'Tuesday', h: '9:00 – 18:00' },
      { d: 'Wednesday', h: '9:00 – 18:00' },
      { d: 'Thursday', h: '9:00 – 18:00' },
      { d: 'Friday', h: '9:00 – 16:00' },
    ],
    trust: ['Small project list', 'Fixed drawing stages', 'Materials priced early', 'Local makers'],
    stats: [
      { value: '24', label: 'Projects completed' },
      { value: '6', label: 'Projects a year' },
      { value: '12 yrs', label: 'In practice' },
    ],
    testimonials: [
      { quote: 'They caught a cost problem at the sketch stage, before we had fallen in love with it. That saved the project.', name: 'Ruth and Alan M.', detail: 'House extension' },
      { quote: 'The joinery drawings were so clear the builder asked who did them.', name: 'Nadia S.', detail: 'Kitchen' },
      { quote: 'A small studio that behaves like a big one, without the layers.', name: 'Jon W.', detail: 'Furniture commission' },
    ],
    faqs: [
      { q: 'How many projects do you take on?', a: 'About six a year, so every drawing gets proper attention.' },
      { q: 'Do you work with our builder?', a: 'Yes. We are happy to coordinate with a builder you trust, or recommend two or three we have worked with.' },
      { q: 'What does a first meeting cost?', a: 'The first conversation is free. A working consultation is two hours, quoted before it is booked.' },
      { q: 'Can you work to a fixed budget?', a: 'Yes. We price materials at the sketch stage and tell you early if the brief and the budget disagree.' },
    ],
    agentJobs: ['Book consultations', 'Answer questions about scope and timelines', 'Send the studio profile', 'Qualify new projects'],
    agentGreeting:
      'Hello, {name}. Would you like to book a consultation, or ask about a project you have in mind?',
    agentFaqs: [
      { q: 'How many projects do you take on?', a: 'About six a year, so every drawing gets proper attention.' },
      { q: 'Do you work with our builder?', a: 'Yes, or we can recommend builders we have worked with.' },
      { q: 'What does a first meeting cost?', a: 'The first conversation is free; a working consultation is quoted first.' },
    ],
  },

  brand: {
    id: 'brand',
    label: 'Brand',
    aliases: ['brand', 'drinks', 'food', 'product', 'ecommerce', 'shop', 'retail', 'coffee'],
    taglines: [
      'Made in small runs, meant to be used',
      'One product, done properly',
    ],
    blurb:
      'An independent brand making a short range of products with a plain ingredient list, a fair price, and packaging you keep.',
    about: [
      'We make a small number of things and try to make them well. When a flavour or a size stops working, it leaves the range instead of staying on a shelf.',
      'Everything is made in small runs with suppliers we can name. If something is out of stock, it is because it is being made, not because it is being promoted.',
    ],
    services: [
      { name: 'The original', desc: 'The one that started it. Always in stock.', duration: 'From $6' },
      { name: 'The range', desc: 'Four flavours, no fillers.', duration: 'From $24' },
      { name: 'Wholesale', desc: 'Cases for shops, cafés and studios.', duration: 'From 24 units' },
      { name: 'Gifting', desc: 'A box, a card, and no plastic.', duration: 'From $40' },
    ],
    hours: [
      { d: 'Monday', h: '9:00 – 17:00' },
      { d: 'Tuesday', h: '9:00 – 17:00' },
      { d: 'Wednesday', h: '9:00 – 17:00' },
      { d: 'Thursday', h: '9:00 – 17:00' },
      { d: 'Friday', h: '9:00 – 15:00' },
    ],
    trust: ['Small-run production', 'Named suppliers', 'Recyclable packaging', 'Ships in 48 hours'],
    stats: [
      { value: '4.8', label: 'Average rating' },
      { value: '38k', label: 'Orders shipped' },
      { value: '48h', label: 'Dispatch time' },
    ],
    testimonials: [
      { quote: 'The only one of these I have re-ordered. The flavour is not trying too hard.', name: 'Cass M.', detail: 'Customer since launch' },
      { quote: 'Packaging arrived without a box inside a box. Small thing, but it matters.', name: 'Owen R.', detail: 'Gift order' },
      { quote: 'We stock it in the café and it sells out before the other fridge does.', name: 'Lena F.', detail: 'Wholesale' },
    ],
    faqs: [
      { q: 'Where do you ship?', a: 'Across the country in 48 hours, with free shipping over $40.' },
      { q: 'What is in it?', a: 'The full ingredient list is on every product page, in the same order as the label.' },
      { q: 'Do you offer wholesale?', a: 'Yes, from 24 units. We will send a price list and a sample box.' },
      { q: 'Is the packaging recyclable?', a: 'Yes. The can, the cap and the carton are all recyclable, and there is no plastic wrap.' },
    ],
    agentJobs: ['Answer product questions', 'Take wholesale enquiries', 'Help with an order', 'Send the price list'],
    agentGreeting:
      'Hi, {name}. Want to know what is in stock, or are you asking about a wholesale order?',
    agentFaqs: [
      { q: 'Where do you ship?', a: 'Across the country in 48 hours, free over $40.' },
      { q: 'Do you offer wholesale?', a: 'Yes, from 24 units, with a sample box.' },
      { q: 'What is in it?', a: 'The full ingredient list is on every product page.' },
    ],
  },
};

export const INDUSTRY_IDS = Object.keys(INDUSTRIES);

export const industryById = (id) => INDUSTRIES[id] || INDUSTRIES.consultant;

export const findIndustry = (id) => INDUSTRIES[id] || null;
