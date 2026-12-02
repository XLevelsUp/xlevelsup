// /solutions/brand: the Brand Identity service page (content lives in components/service/services.data.ts).
import type { Metadata } from 'next';
import ServicePage from '@/components/service/ServicePage';
import { SERVICES } from '@/components/service/services.data';

const data = SERVICES.brand!;

export const metadata: Metadata = {
  title: data.meta.title,
  description: data.meta.description,
  keywords: data.meta.keywords,
  alternates: { canonical: `/solutions/${data.slug}` },
  openGraph: { title: data.meta.title, description: data.meta.description, url: `/solutions/${data.slug}` },
};

export default function BrandPage() {
  return <ServicePage data={data} />;
}
