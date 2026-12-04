import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'SEO, Google Ads & Growth Systems | XLEVELSUP',
    description: 'XLEVELSUP runs SEO and Google Ads campaigns, implements server-side conversion tracking, and builds data-driven growth systems so you are found on search and every lead is measured.',
    alternates: {
        canonical: '/solutions/growth-systems',
    },
};

export default function GrowthSystemsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
