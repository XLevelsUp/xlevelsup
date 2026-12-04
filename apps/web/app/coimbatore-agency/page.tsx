// /coimbatore-agency: the local landing page. Local search terms live here so the service pages can stay general.
import type { Metadata } from 'next';
import CoimbatoreView from '@/components/coimbatore/CoimbatoreView';
import { FAQS } from '@/components/coimbatore/coimbatore.data';

const title = 'Digital Marketing & Web Agency in Coimbatore';
const description = 'XLEVELSUP is a digital agency in Coimbatore for branding, website development, digital marketing, SEO and AI automation. Visit our office in R.S. Puram.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/coimbatore-agency' },
  openGraph: { title: `${title} | XLEVELSUP`, description, url: '/coimbatore-agency' },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
};

export default function CoimbatorePage() {
  return (
    <>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <CoimbatoreView />
    </>
  );
}
