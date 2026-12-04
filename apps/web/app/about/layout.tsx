import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'About Us: Design, Web, Marketing & AI Team',
    description: 'XLEVELSUP is an end-to-end growth partner based in Coimbatore, India — delivering logo design, website development, eCommerce, Meta & Google Ads, social media management, SEO, and AI automation for businesses that want to scale.',
    alternates: {
        canonical: '/about',
    },
};

export default function AboutLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
