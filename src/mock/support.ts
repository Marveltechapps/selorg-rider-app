import type {Faq, LanguageOption, LegalSection} from '../types';

/** `faqs` */
export const FAQS: Faq[] = [
  {q: 'How do I collect my earnings?', a: 'Payouts every Monday via UPI'},
  {
    q: 'What if a customer is unavailable?',
    a: 'Wait 5 min, then contact support',
  },
  {q: 'How to report a wrong item?', a: 'Use the flag option during pickup'},
];

export const SUPPORT_GREETING = 'Hi Arjun! How can we help you today?';
export const SUPPORT_CANNED_REPLY =
  'Thanks! Our support team will look into this and get back to you shortly.';

export const contactNote = (via: 'call' | 'email' | 'chat'): string =>
  via === 'call'
    ? 'Connecting to rider helpline +91 1800 266 0800…'
    : via === 'email'
    ? 'Compose to support@selorg.in — we reply within ~4 hours.'
    : 'Live chat is active below — type your message any time.';

/** `languages` */
export const LANGUAGES: LanguageOption[] = [
  {id: 'English', native: 'English', en: 'English'},
  {id: 'हिन्दी', native: 'हिन्दी', en: 'Hindi'},
  {id: 'ಕನ್ನಡ', native: 'ಕನ್ನಡ', en: 'Kannada'},
  {id: 'தமிழ்', native: 'தமிழ்', en: 'Tamil'},
  {id: 'తెలుగు', native: 'తెలుగు', en: 'Telugu'},
];

/** `privacy` */
export const PRIVACY: LegalSection[] = [
  {
    h: '1. Information we collect',
    b: 'We collect your name, contact details, vehicle and KYC documents, live location while you are online, and delivery activity needed to operate the platform.',
  },
  {
    h: '2. How we use your data',
    b: 'Your location powers order assignment and navigation. Activity data calculates earnings, incentives, and ratings. Documents are used only for identity and eligibility verification.',
  },
  {
    h: '3. Location sharing',
    b: 'Location is tracked only while you are online and on an active delivery. You can turn location sharing off in Settings, but you will not receive orders while it is off.',
  },
  {
    h: '4. Data sharing',
    b: 'We share limited details (name, live location, contact) with customers for active orders. We never sell your personal data to third parties.',
  },
  {
    h: '5. Your rights',
    b: 'You may request a copy or deletion of your data at any time by contacting support@selorg.in. Some records are retained as required by law.',
  },
];

/** `terms` */
export const TERMS: LegalSection[] = [
  {
    h: '1. Eligibility',
    b: 'You must be at least 18 years old, hold a valid driving licence and vehicle registration, and complete KYC verification before accepting deliveries.',
  },
  {
    h: '2. Rider responsibilities',
    b: 'You agree to handle orders with care, follow traffic laws, verify delivery OTPs, and deposit collected COD cash to your hub within your shift.',
  },
  {
    h: '3. Payments & incentives',
    b: 'Earnings are calculated per completed delivery plus applicable incentives, paid weekly via your chosen method. Cancellations may affect eligibility for bonuses.',
  },
  {
    h: '4. Conduct & ratings',
    b: 'Repeated cancellations, late deliveries, or customer complaints may reduce your rating and, in serious cases, lead to suspension from the platform.',
  },
  {
    h: '5. Termination',
    b: 'Either you or Selorg may end this partnership at any time. Outstanding dues and cash deposits must be settled before your account is closed.',
  },
];
