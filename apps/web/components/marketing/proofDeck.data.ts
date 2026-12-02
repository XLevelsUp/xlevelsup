// Hero card deck content: 'value' cards copy About.tsx, 'proof' cards copy Testimonials.tsx. Append an object to add a card.

/** Which brand colour tints the card's glow. Maps to --xlu-brand-1…4. */
export type DeckAccent = 'cyan' | 'blue' | 'violet' | 'magenta';

export interface ValueCard {
  id: string;
  kind: 'value';
  accent: DeckAccent;
  /** Large outlined numeral shown on the card. */
  numeral: string;
  title: string;
  body: string;
}

export interface ProofCard {
  id: string;
  kind: 'proof';
  accent: DeckAccent;
  /** Headline result, e.g. "+300%". */
  metric: string;
  metricLabel: string;
  /** Optional second result shown as a chip. */
  extra?: string;
  client: string;
  person: string;
  /** What we did for them, in a few words. */
  service: string;
}

export type DeckCard = ValueCard | ProofCard;

export const DECK_CARDS: DeckCard[] = [
  {
    id: 'value-one-partner',
    kind: 'value',
    accent: 'cyan',
    numeral: '01',
    title: 'One partner.',
    body: 'Software, automation & marketing—unified.',
  },
  {
    id: 'proof-pratyagara',
    kind: 'proof',
    accent: 'blue',
    metric: '+300%',
    metricLabel: 'online revenue within 6 months',
    client: 'Pratyagara Silks',
    person: 'Poorani Anandakumar',
    service: 'eCommerce engineering',
  },
  {
    id: 'value-precision',
    kind: 'value',
    accent: 'violet',
    numeral: '02',
    title: 'Precision over guesswork.',
    body: 'Every decision is backed by data and systems.',
  },
  {
    id: 'proof-wanderingkite',
    kind: 'proof',
    accent: 'magenta',
    metric: '2.5×',
    metricLabel: 'more conversions',
    extra: '−70% page load time',
    client: 'Wanderingkite Studio',
    person: 'Sandesh Anantha Kumar',
    service: 'High-performance platform',
  },
  {
    id: 'value-compounds',
    kind: 'value',
    accent: 'blue',
    numeral: '03',
    title: 'Infrastructure that compounds.',
    body: 'Built to scale from day one, not retrofitted.',
  },
  {
    id: 'proof-nihaa',
    kind: 'proof',
    accent: 'cyan',
    metric: '8×',
    metricLabel: 'ROI on every campaign',
    client: "Sakthi Chain's",
    person: 'Anand Kumar',
    service: 'Automated customer acquisition',
  },
  {
    id: 'value-accountability',
    kind: 'value',
    accent: 'magenta',
    numeral: '04',
    title: 'Full-stack accountability.',
    body: 'We own outcomes, not just deliverables.',
  },
];
