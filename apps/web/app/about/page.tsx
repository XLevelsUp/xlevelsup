// /about: company page. Server part fetches the live team roster (names + roles only) and hands it to the client view.
import AboutView from '@/components/about/AboutView';
import { getTeamRoster } from '@/lib/team';

export const revalidate = 300;

export default async function AboutPage() {
  const members = await getTeamRoster(); // same people as /team, including anyone not in the ERP yet

  const people = members.map((m) => ({ name: m.name, role: m.role }));
  return <AboutView people={people} />;
}
