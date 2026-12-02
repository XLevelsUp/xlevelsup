// Content for the service pages (/solutions/<slug>). One entry per service; the page template renders it. Keep text short: titles 2–4 words, lines under ~6 words.

export type ServiceId = 'websites' | 'brand' | 'ai-automation' | 'marketing' | 'growth';

export interface ServiceData {
  id: ServiceId;
  slug: string; // URL: /solutions/<slug>
  eyebrow: string;
  title: [string, string]; // second line renders in the brand gradient
  sub: string;
  stages: { title: string; line: string }[]; // the four beats of the pinned "watch it happen" story
  stats: { value: string; label: string }[]; // real results only, shown in the moving ticker
  devices?: { domain: string; desktop: string; tablet: string; phone: string }; // real screenshots of one client on three screens
  work: string[]; // client names from the homepage showcase (solutionsShowcase.data.ts)
  cta: [string, string];
  meta: { title: string; description: string; keywords: string[] };
}

export const SERVICES: Record<ServiceId, ServiceData | undefined> = {
  websites: {
    id: 'websites',
    slug: 'websites',
    eyebrow: 'Websites & online stores',
    title: ['Websites that', 'win customers.'],
    sub: 'Scroll to watch one come to life.',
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
    cta: ["Let's build", 'your website.'],
    meta: {
      title: 'Website Development & eCommerce Stores India | XLEVELSUP',
      description: "XLEVELSUP designs and builds fast marketing websites and eCommerce stores, engineered for conversions and Lighthouse 95+ scores. Your brand's digital home, built to scale.",
      keywords: ['Website Development Company Coimbatore', 'eCommerce Website Development India', 'Web Design Agency India', 'Next.js Website Development', 'XLEVELSUP'],
    },
  },
  brand: {
    id: 'brand',
    slug: 'brand',
    eyebrow: 'Brand identity',
    title: ['Brands people', 'remember.'],
    sub: 'Scroll to watch one take shape.',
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
    cta: ["Let's build", 'your brand.'],
    meta: {
      title: 'Brand Identity & Logo Design Agency Coimbatore | XLEVELSUP',
      description: 'XLEVELSUP designs brand identities: logos, colour and type systems, visiting cards, stall banners, posters and merch, built to look right in print and online.',
      keywords: ['Brand Identity Design Coimbatore', 'Logo Design Agency India', 'Visiting Card Design', 'Stall Banner Design', 'Brand Guidelines', 'XLEVELSUP'],
    },
  },
  'ai-automation': {
    id: 'ai-automation',
    slug: 'ai-automation',
    eyebrow: 'AI automation',
    title: ['Your best salesperson', 'never sleeps.'],    sub: 'Scroll to watch it work.',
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
    cta: ['Put AI to work', 'for your business.'],
    meta: {
      title: 'AI Automation & AI Assistants for Business | XLEVELSUP',
      description: 'XLEVELSUP builds AI assistants and automations that answer customers 24/7, qualify leads, book visits and alert your team, in your customers’ language. See Sara, the AI advisor we built for Alusea.',
      keywords: ['AI Automation India', 'AI Chatbot for Business', 'AI Voice Assistant', 'WhatsApp Automation', 'Custom AI Agent Workflows', 'n8n Automation Agency', 'XLEVELSUP'],
    },
  },
  marketing: undefined,
  growth: undefined,
};
