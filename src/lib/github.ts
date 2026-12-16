export const GITHUB_USER = "Luziferri";

export type Repo = {
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  html_url: string;
  homepage: string | null;
  topics: string[];
  fork: boolean;
  pushed_at: string;
};

// Fetched at build time (static export). The deploy workflow rebuilds daily to refresh it.
export async function getRepos(): Promise<Repo[]> {
  const res = await fetch(
    `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`,
    {
      headers: {
        Accept: "application/vnd.github+json",
        ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
      },
    },
  );
  if (!res.ok) return [];
  const repos: Repo[] = await res.json();
  return repos.filter((r) => !r.fork && r.name !== GITHUB_USER && !r.name.endsWith(".github.io"));
}
