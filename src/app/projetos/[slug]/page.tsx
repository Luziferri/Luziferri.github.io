import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectView from "@/components/ProjectView";
import { asset, getProject, projects } from "@/data/projects";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  return p ? { title: `${p.name} — Ricardo`, description: p.tagline } : {};
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) notFound();
  return (
    <ProjectView
      project={{ ...p, cover: asset(p.cover), media: p.media.map((m) => (m.type === "video" ? { ...m, src: asset(m.src), poster: asset(m.poster) } : { ...m, src: asset(m.src) })) }}
      others={projects.filter((o) => o.slug !== slug).map((o) => ({ slug: o.slug, name: o.name, kind: o.kind, kindEn: o.en.kind, color: o.color, cover: asset(o.cover) }))}
    />
  );
}
