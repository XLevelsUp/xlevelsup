import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Contact Us',
    description: 'Get in touch with XLEVELSUP to talk about your brand, website, marketing or AI automation. Call, email, WhatsApp or visit our office in R.S. Puram, Coimbatore.',
    alternates: {
        canonical: '/contact',
    },
};

export default function ContactLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
