// Content for the service pages (/solutions/<slug>). One entry per service; the page template renders it. Keep text short: titles 2–4 words, lines under ~6 words.

export type ServiceId = 'websites' | 'brand' | 'ai-automation' | 'marketing' | 'growth';

export interface ServiceData {
  id: ServiceId;
  slug: string; // URL: /solutions/<slug>
  eyebrow: string;
  title: [string, string]; // second line renders in the brand gradient
  sub: string;
  description?: string; // optional one-line intro under the hero title
  stages: { title: string; line: string }[]; // the four beats of the pinned "watch it happen" story
  stats: { value: string; label: string }[]; // real results only, shown in the moving ticker
  devices?: { domain: string; desktop: string; tablet: string; phone: string }; // real screenshots of one client on three screens
  work: string[]; // client names from the homepage showcase (solutionsShowcase.data.ts)
  cta: [string, string];
  meta: { title: string; description: string };
}

export const SERVICES: Record<ServiceId, ServiceData | undefined> = {
  websites: {
    id: 'websites',
    slug: 'websites',
    eyebrow: 'Websites & online stores',
    title: ['Designed to Impress.', 'Built to Convert.'],
    sub: 'Scroll to watch one come to life.',
    description: 'Create a digital experience that looks great, works smoothly and supports business growth.',
    stages: [
      { title: 'Plan', line: 'The layout, mapped out.' },
      { title: 'Design', line: 'Your brand on every page.' },
      { title: 'Build', line: 'Real content, hand-coded.' },
      { title: 'Launch', line: 'Live, fast and selling.' },
    ],
    stats: [
      { value: '95+', label: 'speed score' },
      { value: '2.5x', label: 'conversions' },
      { value: '4x', label: 'organic traffic' },
      { value: '2x', label: 'bookings' },
    ],
    devices: { domain: 'sakthichains.com', desktop: '/work/sakthi-chains.webp', tablet: '/work/sakthi-chains-tablet.webp', phone: '/work/sakthi-chains-phone.webp' },
    work: ['Wandering Kite', 'Sakthi Chains', 'Alusea', 'Nihaa Jewels', 'TagMyTaxi', 'Rajendra Glass House'],
    cta: ["Let's Build Your", 'Digital Advantage.'],
    meta: {
      title: 'Website Development & eCommerce Stores India | XLEVELSUP',
      description: "XLEVELSUP designs and builds fast marketing websites and eCommerce stores, engineered for conversions and Lighthouse 95+ scores. Your brand's digital home, built to scale.",
    },
  },
  brand: {
    id: 'brand',
    slug: 'brand',
    eyebrow: 'Brand identity',
    title: ['Built to Stand Out.', 'Designed to Stay.'],
    sub: 'Scroll to watch one take shape.',
    description: 'Build a distinctive brand with thoughtful logos, visual identities and consistent design.',
    stages: [
      { title: 'Discover', line: 'Who you are, in one mood.' },
      { title: 'Mark', line: 'A logo that is yours.' },
      { title: 'System', line: 'Colours, type and voice.' },
      { title: 'Everywhere', line: 'Cards, banners and merch.' },
    ],
    stats: [
      { value: '9', label: 'brands in our studio' },
      { value: 'Logo', label: 'to stall banner' },
      { value: 'Print', label: '+ digital, one system' },
      { value: 'Merch', label: 'tees, cards, posters' },
    ],
    work: [], // the brand page shows its own logo wall and gallery instead
    cta: ["Let's Make Your Brand", 'Unforgettable.'],
    meta: {
      title: 'Brand Identity & Logo Design Agency Coimbatore | XLEVELSUP',
      description: 'XLEVELSUP designs brand identities: logos, colour and type systems, visiting cards, stall banners, posters and merch, built to look right in print and online.',
    },
  },
  'ai-automation': {
    id: 'ai-automation',
    slug: 'ai-automation',
    eyebrow: 'AI automation',
    title: ['Your Business, Always', 'One Step Ahead.'], sub: 'Scroll to watch it work.',
    description: 'Give your team more time to focus with connected, intelligent business automation.',
    stages: [
      { title: 'Message', line: 'A customer asks at 11:40 PM.' },
      { title: 'Reply', line: 'Answered in seconds.' },
      { title: 'Qualify', line: 'The right questions, asked.' },
      { title: 'Book', line: 'Booked. Your team is alerted.' },
    ],
    stats: [
      { value: '24/7', label: 'always answering' },
      { value: '5', label: 'languages · Sara on alusea.in' },
      { value: 'Voice', label: '+ text, in one assistant' },
    ],
    work: [], // the live example (Sara on alusea.in) has its own spotlight section
    cta: ['Let AI Handle the Routine.', 'You Handle the Growth.'],
    meta: {
      title: 'AI Automation & AI Assistants for Business | XLEVELSUP',
      description: 'XLEVELSUP builds AI assistants and automations that answer customers 24/7, qualify leads, book visits and alert your team, in your customers’ language. See Sara, the AI advisor we built for Alusea.',
    },
  },
  marketing: undefined,
  growth: undefined,
};
