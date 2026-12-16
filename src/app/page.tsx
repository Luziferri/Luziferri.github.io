import HomeExperience from "@/components/HomeExperience";
import About from "@/components/About";
import { asset, projects } from "@/data/projects";
import { getRepos } from "@/lib/github";

export default async function Home() {
  const repos = await getRepos().catch(() => []);
  const items = projects.map((p) => ({
    slug: p.slug,
    name: p.name,
    kind: p.kind,
    year: p.year,
    tagline: p.tagline,
    color: p.color,
    cover: asset(p.cover),
    en: { kind: p.en.kind, tagline: p.en.tagline },
  }));
  const featured = new Set(projects.flatMap((p) => p.links.map((l) => l.href.split("/")[4]?.toLowerCase())));
  const others = repos.filter((r) => !featured.has(r.name.toLowerCase())).slice(0, 8);
  return (
    <main>
      <HomeExperience items={items} />
      <About others={others} total={repos.length} />
    </main>
  );
}
