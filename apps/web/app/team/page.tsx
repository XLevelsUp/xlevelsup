import type { Metadata } from 'next';
import { getTeamRoster } from '@/lib/team';
import TeamView from '@/components/team/TeamView';

export const metadata: Metadata = {
  title: 'Meet the Team',
  description:
    'Meet the engineers, marketers, designers, and strategists at XLEVELSUP who build growth systems that scale your business X times more. Based in Coimbatore, India.',
  alternates: {
    canonical: '/team',
  },
  openGraph: {
    title: 'Meet the Team | XLEVELSUP',
    description:
      'Engineers, marketers, designers and strategists united by one obsession — growing your business X times more.',
    url: '/team',
    type: 'website',
  },
};

// Revalidate every 5 minutes so new employees appear quickly
export const revalidate = 300;

// The roster comes from the ERP; people not in the ERP yet are added in lib/team.ts (NOT_IN_ERP_YET).
export default async function TeamPage() {
  const members = await getTeamRoster();
  return <TeamView members={members} />;
}
