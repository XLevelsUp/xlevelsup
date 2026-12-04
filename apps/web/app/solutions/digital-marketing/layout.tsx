import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Social Media Management, Meta Ads & Content Creation | XLEVELSUP',
    description: 'XLEVELSUP manages your social media, creates high-performing ad creatives, and runs Meta Ads campaigns engineered to drive measurable revenue growth for your brand.',
    alternates: {
        canonical: '/solutions/digital-marketing',
    },
};

export default function DigitalMarketingLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
