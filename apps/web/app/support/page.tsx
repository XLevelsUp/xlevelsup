// /support: metadata + ContactPage schema here (server), the page itself in SupportView (client, for motion and the live open/closed badge).
import type { Metadata } from 'next';
import SupportView from '@/components/support/SupportView';

export const metadata: Metadata = {
  title: 'Support — Get Help from XLEVELSUP',
  description: 'Reach the XLEVELSUP team in Coimbatore. Phone, email and WhatsApp support for existing clients, with published response times and office hours.',
  alternates: { canonical: '/support' },
  openGraph: {
    title: 'Support — Get Help from XLEVELSUP',
    description: 'Phone, email and WhatsApp support with published response times. Monday to Friday, 9:00 AM - 6:00 PM IST.',
    url: '/support',
  },
};

// ContactPage schema, linked to the Organization in app/layout.tsx (keep phone/email/hours in sync with SupportView).
const schema = {
  '@context': 'https://schema.org',
  '@type': 'ContactPage',
  name: 'XLEVELSUP Support',
  url: 'https://www.xlevelsup.com/support',
  mainEntity: {
    '@type': 'Organization',
    '@id': 'https://www.xlevelsup.com/#organization',
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+91-90470-55888',
      email: 'hello@xlevelsup.com',
      contactType: 'technical support',
      areaServed: 'IN',
      availableLanguage: ['English', 'Tamil'],
      hoursAvailable: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '18:00' },
    },
  },
};

export default function SupportPage() {
  return (
    <>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <SupportView />
    </>
  );
}
