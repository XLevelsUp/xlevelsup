import type { Metadata } from 'next';
import { getTeamMembers, type TeamMember } from '@/lib/team';
import TeamView from '@/components/team/TeamView';

export const metadata: Metadata = {
  title: 'Meet the Team | XLEVELSUP — The People Behind the Growth',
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

// People not in the ERP roster yet. Each is shown only while the ERP has nobody with the same name, so adding them there
// takes over automatically (no duplicate). Remove an entry once the ERP has them.
const NOT_IN_ERP_YET: TeamMember[] = [
  { id: -1, employee_id: 'TEMP', name: 'Ajay Vinayak', role: 'Team Lead', department: 'Leadership', employment_type: 'Full-time', joining_date: '', hierarchy_level: 1, exec_order: 3, specialty: null },
];

export default async function TeamPage() {
  const roster = await getTeamMembers();
  const known = new Set(roster.map((m) => m.name.trim().toLowerCase()));
  const members = [...roster, ...NOT_IN_ERP_YET.filter((m) => !known.has(m.name.trim().toLowerCase()))];
  return <TeamView members={members} />;
}
