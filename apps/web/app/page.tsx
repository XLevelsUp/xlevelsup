import type { Metadata } from 'next';
import Hero from '@/components/sections/Hero';
import SolutionsShowcase from '@/components/sections/SolutionsShowcase';
import SocialProof from '@/components/sections/SocialProof';
import About from '@/components/sections/About';
import Testimonials from '@/components/sections/Testimonials';
import FAQ from '@/components/sections/FAQ';
import { FAQS } from '@/components/sections/faq.data';
import Contact from '@/components/sections/Contact';
import LeadMagnetPopup from '@/components/LeadMagnetPopup';

export const dynamic = 'force-static';
export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Digital Marketing, Web Design & AI Automation Agency India | XLEVELSUP',
  description:
    'XLEVELSUP is your end-to-end growth partner in India. We design logos, build websites & eCommerce stores, run Meta & Google Ads, manage social media, rank you on Google, and automate workflows with AI.',
  alternates: {
    canonical: '/',
  },
  keywords: [
    'Logo Design Company India',
    'Brand Identity Design',
    'Social Media Agency Coimbatore',
    'Meta Ads Management',
    'Google Ads Agency India',
    'Website Development Coimbatore',
    'eCommerce Development India',
    'AI Automation India',
    'Digital Marketing Agency Coimbatore',
    'XLEVELSUP',
    'XLU',
  ],
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
};

export default function Home() {
  return (
    <main className='min-h-screen'>
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      {/* Hero: "The Growth Line", one 3D studio scene showing all six services at work. */}
      <Hero />
      {/* Our solutions, proven by real client builds (replaces the old Services grid on the homepage). */}
      <SolutionsShowcase />
      {/* Everything below the hero sits on the same surface as the showcase sheet. */}
      <div className='relative z-10' style={{ background: '#0C0C13' }}>
        <SocialProof />
        <About />
        <Testimonials />
        <FAQ />
        <Contact />
      </div>
      <LeadMagnetPopup />
    </main>
  );
}
