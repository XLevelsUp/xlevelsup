import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Digital Marketing & Social Media Agency',
    description: 'XLEVELSUP combines creative content, social media marketing and Meta Ads to help your brand reach the right audience and turn attention into customers.',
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
