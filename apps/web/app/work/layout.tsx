import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Our Work | Engineered Results & Client Case Studies | XLEVELSUP',
    description: 'Explore XLEVELSUP\'s portfolio — real projects with measurable outcomes across eCommerce, brand design, and digital presence for businesses across industries.',
    alternates: {
        canonical: '/work',
    },
};

export default function WorkLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
