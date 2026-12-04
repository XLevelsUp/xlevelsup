// "Our solutions, proven": each slide pairs one XLEVELSUP solution with a real client build. Results come from the /work page.

export interface ShowcaseSlide {
  client: string;
  solution: string; // what we did for them
  result: string; // the big number (or short word)
  resultLabel: string;
  url: string;
  domain: string; // shown in the browser frame's address bar
  image: string; // tall screenshot in /public/work, pans inside the frame
  accent: string; // the client's brand colour, used for the glow
}

// The first four are the featured builds (phones show only these).
export const SLIDES: ShowcaseSlide[] = [
  { client: 'Wandering Kite', solution: 'Photography studio website', result: '2.5x', resultLabel: 'conversions', url: 'https://www.wanderingkite.in', domain: 'wanderingkite.in', image: '/work/wanderingkite.webp', accent: '#FF5A1F' },
  { client: 'Sakthi Chains', solution: 'Luxury jewellery brand site', result: 'Online', resultLabel: 'showroom appointments', url: 'https://sakthichains.com', domain: 'sakthichains.com', image: '/work/sakthi-chains.webp', accent: '#C9A24A' },
  { client: 'Alusea', solution: 'Manufacturer website', result: 'Online', resultLabel: 'consultation bookings', url: 'https://www.alusea.in', domain: 'alusea.in', image: '/work/alusea.webp', accent: '#3B5BA9' },
  { client: 'MeetMyPets', solution: 'App product', result: 'iOS + Android', resultLabel: 'built in-house', url: 'https://www.meetmypets.app', domain: 'meetmypets.app', image: '/work/meetmypets.webp', accent: '#FF1F5A' },
  { client: 'Nihaa Jewels', solution: 'Website & SEO', result: '4x', resultLabel: 'organic traffic', url: 'https://www.nihaajewels.com', domain: 'nihaajewels.com', image: '/work/nihaa-jewels.webp', accent: '#D4A937' },
  { client: 'TagMyTaxi', solution: 'Brand & UX', result: '2x', resultLabel: 'booking inquiries', url: 'https://tagmytaxi.ae', domain: 'tagmytaxi.ae', image: '/work/tagmytaxi.webp', accent: '#E11D48' },
  { client: 'Studio OS', solution: 'Studio management platform', result: '70%', resultLabel: 'less manual work', url: 'https://www.wanderingkite.in/studiospace', domain: 'wanderingkite.in/studiospace', image: '/work/studio-os.webp', accent: '#F97316' },
  { client: 'Rajendra Glass House', solution: 'Catalogue & local search', result: 'Direct', resultLabel: 'quote requests', url: 'https://www.rajendraglasshouse.com', domain: 'rajendraglasshouse.com', image: '/work/rajendra-glass-house.webp', accent: '#C9A646' },
];

export const SHOWCASE_COPY = {
  eyebrow: 'Our solutions',
  title: ['Brand. Build. Automate. Grow.'],
  sub: 'Real Projects. Real Impact.',
  endTitle: 'Your Success Story Starts Here.',
};
