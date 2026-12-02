'use client';

import { useEffect, useRef, useState } from 'react';
import { m as motion, useReducedMotion } from 'framer-motion';
import { EASE, Eyebrow, GRADIENT_TEXT, HEADING } from '@/components/sections/landing';

// /privacy: header, three at-a-glance commitments, then the full policy (wording unchanged) beside a sticky scroll-spy contents list. One section gap everywhere (S).

const EFFECTIVE_DATE = 'April 7, 2026';
const S = 'clamp(4rem,10vh,7rem)'; // the one gap between sections

// Three commitments straight from the policy (each links to its section).
const GLANCE = [
    { text: 'We never sell your data', target: 'third-party', icon: 'M12 3l8 4v5c0 4.5-3.4 8.4-8 9-4.6-.6-8-4.5-8-9V7zM9 12l2 2 4-4' },
    { text: 'Encrypted in transit and at rest', target: 'data-security', icon: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3' },
    { text: 'Your rights, answered within 30 days', target: 'your-rights', icon: 'M12 8v4l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
];

/** Section ids drive both the anchors and the index — single source of truth. */
const SECTIONS = [
    { id: 'information-we-collect', title: '1. Information We Collect' },
    { id: 'tracking-analytics', title: '2. Tracking & Analytics' },
    { id: 'how-we-use', title: '3. How We Use Your Data' },
    { id: 'third-party', title: '4. Third-Party Data Sharing' },
    { id: 'data-security', title: '5. Data Security' },
    { id: 'your-rights', title: '6. Your Rights (GDPR & CCPA)' },
    { id: 'data-retention', title: '7. Data Retention' },
    { id: 'cookies', title: '8. Cookies & Tracking Technologies' },
    { id: 'policy-changes', title: '9. Changes to This Policy' },
    { id: 'contact-us', title: '10. Contact Us' },
];

// ─── Layout helpers ──────────────────────────────────────────────────────────

function SectionBlock({
    id,
    title,
    children,
}: {
    id: string;
    title: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <section id={id} className='scroll-mt-28'>
            <div className='mb-5 flex items-center gap-3'>
                <div
                    className='h-7 w-1 shrink-0 rounded-full'
                    style={{ background: 'var(--xlu-brand-gradient)' }}
                />
                <h2 className='text-[clamp(1.25rem,2vw,1.6rem)] font-medium tracking-[-0.02em] text-white' style={HEADING}>{title}</h2>
            </div>
            <div
                className='space-y-4 leading-relaxed'
                style={{ color: 'var(--xlu-ink-muted)' }}
            >
                {children}
            </div>
        </section>
    );
}

function SubHeading({ children }: { children: React.ReactNode }) {
    return (
        <h3 className='mb-2 mt-6 font-semibold' style={{ color: 'var(--xlu-ink)' }}>
            {children}
        </h3>
    );
}

function List({ items }: { items: string[] }) {
    return (
        <ul className='space-y-2.5'>
            {items.map((item, i) => (
                <li key={i} className='flex items-start gap-3'>
                    <span
                        className='mt-2 h-1.5 w-1.5 shrink-0 rounded-full'
                        style={{ background: 'var(--xlu-brand-1)', opacity: 0.7 }}
                    />
                    <span>{item}</span>
                </li>
            ))}
        </ul>
    );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function PrivacyPolicyPage() {
    const reduced = useReducedMotion();
    const [activeId, setActiveId] = useState<string>(SECTIONS[0].id);
    const observerRef = useRef<IntersectionObserver | null>(null);

    // Scroll-spy — marks the section currently in view.
    useEffect(() => {
        const io = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((e) => e.isIntersecting)
                    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                if (visible[0]) setActiveId(visible[0].target.id);
            },
            { rootMargin: '-20% 0px -70% 0px', threshold: 0 },
        );
        observerRef.current = io;
        for (const s of SECTIONS) {
            const el = document.getElementById(s.id);
            if (el) io.observe(el);
        }
        return () => io.disconnect();
    }, []);

    return (
        <main className='xlu relative -mt-20 overflow-x-clip' style={{ background: '#0C0C13' }}>
            <div className='xlu-container pt-32'>
                {/* Header */}
                <motion.div
                    className='max-w-3xl'
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
                    animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
                    transition={{ duration: 0.9, ease: EASE }}
                >
                    <Eyebrow>Legal</Eyebrow>
                    <h1 className='mt-5 text-[clamp(2.8rem,6vw,5rem)] font-medium leading-[0.95] tracking-[-0.05em] text-white' style={HEADING}>
                        Privacy <span style={GRADIENT_TEXT}>Policy.</span>
                    </h1>
                    <p className='mt-5 text-[15px] text-white/55'>
                        Effective Date: <span className='font-medium text-white'>{EFFECTIVE_DATE}</span>
                    </p>
                </motion.div>

                {/* At a glance: three commitments taken from the policy below */}
                <div className='grid gap-4 sm:grid-cols-3' style={{ paddingTop: S }}>
                    {GLANCE.map((g, i) => (
                        <motion.a
                            key={g.text}
                            href={`#${g.target}`}
                            initial={{ opacity: 0, y: reduced ? 0 : 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.9, ease: EASE, delay: 0.15 + i * 0.08 }}
                            className='group flex items-center gap-4 rounded-[24px] border border-white/[0.08] bg-[#111119] p-5 transition-colors duration-500 hover:border-white/25'
                        >
                            <span className='grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-[#07070B]' style={{ background: 'linear-gradient(135deg, #22D3EE, #A855F7)' }}>
                                <svg width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d={g.icon} /></svg>
                            </span>
                            <span className='text-[17px] font-medium leading-snug text-white' style={HEADING}>{g.text}</span>
                        </motion.a>
                    ))}
                </div>

                <div className='grid gap-10 lg:grid-cols-[minmax(0,0.3fr)_minmax(0,0.7fr)] lg:gap-14' style={{ paddingTop: S, paddingBottom: S }}>
                    {/* Sticky contents with scroll-spy */}
                    <nav aria-label='Document sections' className='hidden lg:block'>
                        <div className='sticky top-28'>
                            <p className='mb-4 text-[11px] uppercase tracking-[0.3em] text-white/40'>Contents</p>
                            <ul className='relative space-y-0.5 border-l border-white/10'>
                                {SECTIONS.map((s) => {
                                    const active = activeId === s.id;
                                    return (
                                        <li key={s.id} className='relative'>
                                            <span aria-hidden className='absolute -left-px top-0 h-full w-[2px] origin-top transition-transform duration-500' style={{ background: 'linear-gradient(180deg, #22D3EE, #A855F7)', transform: `scaleY(${active ? 1 : 0})` }} />
                                            <a href={`#${s.id}`} className={`block py-2 pl-4 text-[14px] leading-snug transition-colors duration-300 ${active ? 'text-white' : 'text-white/45 hover:text-white/80'}`}>
                                                {s.title}
                                            </a>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </nav>

                    {/* Document body (wording unchanged) */}
                    <motion.div
                        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
                        animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
                        transition={{ duration: 0.9, ease: EASE, delay: 0.1 }}
                    >
                        <div className='space-y-12 rounded-[28px] border border-white/[0.08] bg-[#111119] p-[clamp(1.5rem,4vw,3rem)]'>
                            {/* Introduction */}
                            <div className='space-y-4 leading-relaxed' style={{ color: 'var(--xlu-ink-muted)' }}>
                                <p>
                                    XLEVELSUP (&ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) operates as an end-to-end technology solutions and
                                    software engineering firm. This Privacy Policy governs how we collect, process, store,
                                    and protect personal data obtained through our website (xlevelsup.com), our service
                                    delivery workflows, and our digital marketing infrastructure.
                                </p>
                                <p>
                                    By accessing our website or engaging with our services, you acknowledge and agree to
                                    the terms of this Privacy Policy. If you do not agree, please discontinue use of our
                                    platform immediately.
                                </p>
                            </div>

                            {/* 1. Information We Collect */}
                            <SectionBlock id='information-we-collect' title='1. Information We Collect'>
                                <p>
                                    We collect the following categories of personal data through defined touchpoints
                                    across our digital infrastructure:
                                </p>

                                <SubHeading>a. Contact &amp; Inquiry Data</SubHeading>
                                <List items={[
                                    'Full name, email address, phone number, and company name submitted via our contact forms.',
                                    'Nature of the business inquiry and any supporting detail you voluntarily provide.',
                                    'Consent records and submission timestamps retained for compliance purposes.',
                                ]} />

                                <SubHeading>b. Booking &amp; Scheduling Data</SubHeading>
                                <List items={[
                                    'Meeting preferences, time zones, and calendar metadata collected via Cal.com when you schedule a discovery or strategy call.',
                                    'Post-meeting notes and communication history retained in our CRM system.',
                                ]} />

                                <SubHeading>c. Technical &amp; Behavioural Data</SubHeading>
                                <List items={[
                                    'IP address, browser type, operating system, referral URL, and device identifiers.',
                                    'Pages visited, session duration, scroll depth, and click-path analytics.',
                                    'Conversion events triggered on our website (e.g., form submissions, CTA clicks, booking completions).',
                                ]} />

                                <SubHeading>d. Client &amp; Project Data</SubHeading>
                                <List items={[
                                    'Business information, technical requirements, and project specifications shared during an active engagement.',
                                    'Access credentials and API keys provided for integration work—stored in encrypted, access-controlled vaults and never committed to version control.',
                                ]} />
                            </SectionBlock>

                            {/* 2. Tracking & Analytics */}
                            <SectionBlock id='tracking-analytics' title={<>2. Tracking &amp; Analytics</>}>
                                <p>
                                    We operate a multi-layer analytics infrastructure designed for precise measurement of
                                    marketing performance and product behaviour. This includes:
                                </p>

                                <SubHeading>Google Analytics 4 (GA4)</SubHeading>
                                <p>
                                    We use GA4 to capture session-level behavioural data, traffic attribution, and
                                    conversion funnel analysis. Data is processed under Google&rsquo;s Data Processing
                                    Addendum and may be stored on Google&rsquo;s infrastructure outside your country of
                                    residence.
                                </p>

                                <SubHeading>Meta Pixel &amp; Conversions API (CAPI)</SubHeading>
                                <p>
                                    We deploy the Meta Pixel for client-side event tracking and supplement it with
                                    server-side tracking via Meta&rsquo;s Conversions API (CAPI). This server-side layer
                                    transmits hashed event data—including hashed email addresses and phone numbers—
                                    directly from our servers to Meta&rsquo;s platform to improve ad measurement accuracy
                                    and reduce reliance on browser-based cookies. All personally identifiable signals are
                                    hashed using SHA-256 prior to transmission.
                                </p>

                                <SubHeading>Server-Side Tag Management</SubHeading>
                                <p>
                                    We employ server-side tagging infrastructure to process and route analytics events
                                    before they reach third-party platforms. This provides greater control over data
                                    fidelity, reduces client-side script load, and limits raw user data exposure to
                                    third-party JavaScript environments.
                                </p>
                                <p>
                                    You may opt out of analytics tracking by enabling your browser&rsquo;s Do Not Track
                                    signal, using a compliant ad blocker, or exercising your rights as described in
                                    Section 6 of this policy.
                                </p>
                            </SectionBlock>

                            {/* 3. How We Use Your Data */}
                            <SectionBlock id='how-we-use' title='3. How We Use Your Data'>
                                <p>We process your personal data for the following lawful purposes:</p>
                                <List items={[
                                    'Service Delivery: To scope, architect, and deliver software engineering and digital growth solutions tailored to your business.',
                                    'Communication: To respond to inquiries, send project updates, and conduct client onboarding.',
                                    'Marketing & Retargeting: To run algorithmic advertising campaigns on platforms including Meta and Google, optimised using behavioural signals and lookalike audience modelling.',
                                    'Analytics & Optimisation: To measure campaign performance, improve user experience, and inform product and infrastructure decisions.',
                                    'Legal & Compliance: To fulfil contractual obligations, maintain records for financial audits, and respond to lawful requests from regulatory authorities.',
                                    'Recruitment: If you apply for a position, to evaluate your application and communicate with you throughout the hiring process.',
                                ]} />
                            </SectionBlock>

                            {/* 4. Third-Party Sharing */}
                            <SectionBlock id='third-party' title='4. Third-Party Data Sharing'>
                                <p className='font-semibold' style={{ color: 'var(--xlu-ink)' }}>
                                    We do not sell, rent, or trade your personal data to any third party.
                                </p>
                                <p>
                                    We share data only with trusted infrastructure and service partners who are bound by
                                    contractual data processing agreements (DPAs) and operate under industry-standard
                                    security controls. These partners include:
                                </p>
                                <List items={[
                                    'Amazon Web Services (AWS): Cloud hosting, storage, and compute infrastructure.',
                                    'Vercel: Application deployment and edge-network hosting for our web platform.',
                                    'Google Workspace: Business email, document collaboration, and internal communication.',
                                    'Cal.com: Meeting scheduling and calendar management.',
                                    'CRM Platforms: Client relationship management and sales pipeline tracking.',
                                    'Meta Platforms: Advertising campaign management and server-side conversion data sharing.',
                                    'Google Ads / Google Marketing Platform: Paid search and display campaign management.',
                                ]} />
                                <p>
                                    All third-party partners are selected based on their compliance posture, data residency
                                    policies, and security certifications. We conduct periodic reviews of these
                                    partnerships.
                                </p>
                                <p>
                                    We may disclose your data to legal authorities when required by applicable law, court
                                    order, or governmental regulation, and only to the minimum extent necessary.
                                </p>
                            </SectionBlock>

                            {/* 5. Data Security */}
                            <SectionBlock id='data-security' title='5. Data Security'>
                                <p>
                                    We implement technical and organisational measures commensurate with the sensitivity
                                    of the data we process. Our security posture includes:
                                </p>
                                <List items={[
                                    'Encryption in Transit: All data transmitted between your browser and our servers is protected via TLS 1.2/1.3.',
                                    'Encryption at Rest: Sensitive client data and credentials are stored using AES-256 encryption.',
                                    'Access Control: Systems are governed by role-based access control (RBAC). Access to personal data is granted on a strict need-to-know basis.',
                                    'Secure Cloud Infrastructure: Our production environment runs on SOC 2-compliant platforms (AWS, Vercel).',
                                    'Credential Management: Client API keys and secrets are stored in encrypted vaults and never committed to version control repositories.',
                                    'Regular Security Reviews: We conduct internal security assessments and rely on our cloud providers’ ongoing penetration testing and compliance programmes.',
                                ]} />
                                <p>
                                    Despite these controls, no system is impenetrable. In the event of a data breach that
                                    poses a material risk to your rights and freedoms, we will notify affected individuals
                                    and relevant supervisory authorities within the timeframes required by applicable law.
                                </p>
                            </SectionBlock>

                            {/* 6. Your Rights */}
                            <SectionBlock id='your-rights' title={<>6. Your Rights (GDPR &amp; CCPA)</>}>
                                <p>
                                    Depending on your jurisdiction, you may have the following rights regarding your
                                    personal data:
                                </p>

                                <SubHeading>Under GDPR (EU / EEA Residents)</SubHeading>
                                <List items={[
                                    'Right to Access: Request a copy of the personal data we hold about you.',
                                    'Right to Rectification: Request correction of inaccurate or incomplete data.',
                                    'Right to Erasure: Request deletion of your data where there is no lawful basis for continued processing.',
                                    'Right to Restriction: Request that we limit the manner in which we process your data.',
                                    'Right to Data Portability: Request your data in a structured, machine-readable format.',
                                    'Right to Object: Object to processing based on legitimate interests or for direct marketing purposes.',
                                    'Right to Withdraw Consent: Where processing is based on consent, withdraw it at any time without affecting the lawfulness of prior processing.',
                                ]} />

                                <SubHeading>Under CCPA (California Residents)</SubHeading>
                                <List items={[
                                    'Right to Know: Request disclosure of the categories and specific pieces of personal information we have collected.',
                                    'Right to Delete: Request deletion of personal information, subject to statutory exceptions.',
                                    'Right to Opt-Out of Sale: We do not sell personal information; no opt-out is required.',
                                    'Right to Non-Discrimination: We will not discriminate against you for exercising your privacy rights.',
                                ]} />

                                <p>
                                    To exercise any of the above rights, please contact us at{' '}
                                    <a
                                        href='mailto:hello@xlevelsup.com'
                                        className='xlu-link'
                                        style={{ color: 'var(--xlu-brand-1)' }}
                                    >
                                        hello@xlevelsup.com
                                    </a>
                                    . We will respond within 30 days of receiving a verifiable request.
                                </p>
                            </SectionBlock>

                            {/* 7. Data Retention */}
                            <SectionBlock id='data-retention' title='7. Data Retention'>
                                <p>
                                    We retain personal data only for as long as necessary to fulfil the purpose for which
                                    it was collected, or as required by applicable law:
                                </p>
                                <List items={[
                                    'Inquiry & Contact Data: Retained for up to 24 months from the date of last interaction, or until you request deletion.',
                                    'Client Project Data: Retained for the duration of the engagement and up to 5 years thereafter for legal and financial audit purposes.',
                                    'Analytics Data: Session-level data is retained in accordance with the retention policies of our analytics providers (typically 14 months for GA4).',
                                    'Job Application Data: Retained for up to 12 months following the conclusion of the relevant recruitment process.',
                                ]} />
                            </SectionBlock>

                            {/* 8. Cookies */}
                            <SectionBlock id='cookies' title={<>8. Cookies &amp; Tracking Technologies</>}>
                                <p>
                                    Our website uses cookies and similar tracking technologies to enhance user experience
                                    and measure marketing performance. The categories we use are:
                                </p>
                                <List items={[
                                    'Strictly Necessary Cookies: Essential for core website functionality. These cannot be disabled.',
                                    'Analytics Cookies: Used by GA4 to collect aggregate session data. Can be opted out via browser settings or by enabling Do Not Track.',
                                    'Marketing Cookies: Used for ad retargeting and conversion tracking via Meta Pixel and Google Ads. Controlled via your ad preferences on those respective platforms.',
                                ]} />
                                <p>
                                    You can manage cookie preferences via your browser settings. Note that disabling
                                    certain cookies may affect the functionality of parts of our website.
                                </p>
                            </SectionBlock>

                            {/* 9. Policy Changes */}
                            <SectionBlock id='policy-changes' title='9. Changes to This Policy'>
                                <p>
                                    We may update this Privacy Policy periodically to reflect changes in our data
                                    practices, technology infrastructure, or applicable law. Material changes will be
                                    communicated by updating the &ldquo;Effective Date&rdquo; at the top of this document.
                                    We encourage you to review this page periodically to remain informed.
                                </p>
                                <p>
                                    Continued use of our website or services following a policy update constitutes your
                                    acceptance of the revised terms.
                                </p>
                            </SectionBlock>

                            {/* 10. Contact */}
                            <SectionBlock id='contact-us' title='10. Contact Us'>
                                <p>
                                    For privacy-related enquiries, data subject requests, or to report a concern, please
                                    contact our designated privacy point of contact:
                                </p>
                                <div
                                    className='mt-2 space-y-1 rounded-xl border p-6'
                                    style={{
                                        borderColor: 'var(--xlu-hairline)',
                                        background: 'var(--xlu-surface-2)',
                                    }}
                                >
                                    <p className='font-semibold' style={{ color: 'var(--xlu-ink)' }}>
                                        XLEVELSUP — Privacy Office
                                    </p>
                                    <p className='text-sm' style={{ color: 'var(--xlu-ink-subtle)' }}>
                                        2nd floor, 178, A, Ramachandra Rd,
                                    </p>
                                    <p className='text-sm' style={{ color: 'var(--xlu-ink-subtle)' }}>
                                        R.S. Puram, Coimbatore &mdash; 641002, Tamil Nadu, India
                                    </p>
                                    <a
                                        href='mailto:hello@xlevelsup.com'
                                        className='xlu-link block pt-1 text-sm'
                                        style={{ color: 'var(--xlu-brand-1)' }}
                                    >
                                        hello@xlevelsup.com
                                    </a>
                                </div>
                            </SectionBlock>
                        </div>

                        {/* Footer note */}
                        <p className='mt-6 text-[13px] text-white/40'>
                            This document was last reviewed on {EFFECTIVE_DATE} and supersedes all prior versions.
                        </p>
                    </motion.div>
                </div>
            </div>
        </main>
    );
}
