import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Careers at XLEVELSUP | Build the Future of Software',
    description: 'We are hiring Senior Full Stack Engineers, Flutter Mobile Engineers and Video Editors in Coimbatore. Help build end-to-end tech solutions for scale.',
    keywords: [
        'Software Engineer Jobs Coimbatore',
        'Full-Stack Developer Jobs India',
        'AI Engineer India',
        'Tech Startup Jobs',
        'Remote Engineering Jobs',
    ],
    alternates: {
        canonical: '/careers',
    },
};

export default function CareersLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
