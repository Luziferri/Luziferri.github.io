"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import type { Project } from "@/data/projects";
import { FadeUp, Parallax, SplitReveal, Wipe } from "./Motion";
import LoopVideo from "./LoopVideo";

type Mini = { slug: string; name: string; cover: string; kind: string };

export default function ProjectView({ project: p, next, others }: { project: Project; next: Mini; others: Mini[] }) {
  const hero = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLAnchorElement>(null);
  const router = useRouter();

  useGSAP(() => {
    window.scrollTo(0, 0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Picks up where the gallery's full-screen transition ends: the picture fills the screen, then makes room for the title.
    gsap.fromTo(hero.current, { minHeight: "92svh" }, { minHeight: "50svh", duration: 1.3, ease: "expo.inOut", delay: 0.1, clearProps: "minHeight" });
    gsap.fromTo(hero.current!.querySelector("img"), { scale: 1.12 }, { scale: 1, duration: 1.8, ease: "expo.out" });
  });

  const goNext = (e: React.MouseEvent) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    const el = nextRef.current!.querySelector<HTMLElement>("[data-next-img]")!;
    const r = el.getBoundingClientRect();
    const clone = el.cloneNode(true) as HTMLElement;
    Object.assign(clone.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, zIndex: "80", margin: "0" });
    document.body.appendChild(clone);
    gsap.to(clone, {
      left: 0,
      top: 0,
      width: window.innerWidth,
      height: window.innerHeight,
      duration: 1,
      ease: "expo.inOut",
      onComplete: () => {
        router.push(`/projetos/${next.slug}/`);
        setTimeout(() => clone.remove(), 600);
      },
    });
  };

  return (
    <main className="relative z-20 bg-[var(--bg)]">
      <div className="flex min-h-svh flex-col pt-[calc(var(--margin)*2+1.75rem)]">
        <div ref={hero} className="relative min-h-[50svh] flex-1 overflow-hidden" style={{ background: p.color }}>
          <img src={p.cover} alt={`${p.name}: capa`} className={`absolute inset-0 h-full w-full ${p.heroFit === "contain" ? "object-contain" : "object-cover"}`} />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 px-[var(--margin)] pb-[var(--margin)] pt-6">
          <SplitReveal as="h1" text={p.name} delay={0.3} className="display title-fit" />
          <div className="flex max-w-[34ch] flex-col items-start gap-4 pb-[0.4em]">
            <SplitReveal as="p" text={p.tagline} delay={0.5} className="text-[length:var(--step-lead)] leading-[1.15]" />
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <a href={p.links[0].href} className="btn">
                {p.links[0].label}
              </a>
              <p className="text-[length:var(--step-small)] text-[var(--muted)]">
                {p.kind}, {p.year}
              </p>
            </div>
          </div>
        </div>
      </div>

      <section aria-labelledby="sobre-projeto" className="grid gap-12 px-[var(--margin)] py-[clamp(96px,12vw,200px)] md:grid-cols-[1fr_1.4fr] md:gap-[var(--margin)]">
        <div>
          <h2 id="sobre-projeto" className="text-[length:var(--step-lead)]">
            {p.kind}, {p.year}
          </h2>
          <FadeUp className="mt-8 flex flex-col gap-6 text-[length:var(--step-small)]">
            <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2">
              <dt className="text-[var(--muted)]">Plataformas</dt>
              <dd>{p.platforms}</dd>
              <dt className="text-[var(--muted)]">Feito com</dt>
              <dd>{p.stack.join(", ")}</dd>
            </dl>
            <div className="flex flex-wrap gap-3">
              {p.links.map((l, i) => (
                <a key={l.href} href={l.href} className={i === 0 ? "btn" : "link self-center"}>
                  {l.label}
                </a>
              ))}
            </div>
          </FadeUp>
        </div>
        <FadeUp className="flex max-w-[52ch] flex-col gap-6">
          {p.body.map((t, i) => (
            <p key={i} className={i > 0 ? "text-[length:var(--step-body)] leading-[1.55]" : "text-[length:clamp(1.25rem,1.1rem+0.5vw,1.5rem)] leading-[1.4]"}>
              {t}
            </p>
          ))}
        </FadeUp>
      </section>

      {p.media.length > 0 && (
        <section aria-label={`Imagens de ${p.name}`} className="grid gap-[var(--margin)] px-[var(--margin)] md:grid-cols-2">
          {p.media.map((m) => (
            <Wipe key={m.src} className={m.wide || p.media.length === 1 ? "md:col-span-2" : ""}>
              {m.type === "video" ? (
                <LoopVideo src={m.src} poster={m.poster} label={m.alt} className="aspect-video w-full" />
              ) : (
                <Parallax speed={0.06}>
                  <img src={m.src} alt={m.alt} loading="lazy" className="w-full object-cover" style={{ background: p.color }} />
                </Parallax>
              )}
            </Wipe>
          ))}
        </section>
      )}

      <section aria-label="Próximo projeto" className="px-[var(--margin)] pb-[var(--margin)] pt-[clamp(120px,14vw,220px)]">
        <Link ref={nextRef} href={`/projetos/${next.slug}/`} onClick={goNext} className="group block"
          onMouseEnter={() => window.dispatchEvent(new CustomEvent("cursor", { detail: "Abrir" }))}
          onMouseLeave={() => window.dispatchEvent(new CustomEvent("cursor", { detail: "" }))}>
          <p className="display title-fit transition-colors group-hover:text-[var(--accent)]">{next.name}</p>
          <p className="mt-3 text-[length:var(--step-small)] text-[var(--muted)]">Próximo projeto, {next.kind.toLowerCase()}</p>
          <div className="mt-8 aspect-[16/7] overflow-hidden">
            <img data-next-img src={next.cover} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-105" />
          </div>
        </Link>
        <h2 className="mt-[clamp(96px,10vw,160px)] text-[length:var(--step-lead)]">Os outros projetos</h2>
        <ul className="mt-6 grid grid-cols-2 gap-[var(--margin)] md:grid-cols-4">
          {others.map((o) => (
            <li key={o.slug}>
              <Link href={`/projetos/${o.slug}/`} className="group block">
                <div className="aspect-[16/10] overflow-hidden">
                  <img src={o.cover} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                </div>
                <p className="mt-3 font-semibold transition-colors group-hover:text-[var(--accent)]">{o.name}</p>
                <p className="text-[length:var(--step-small)] text-[var(--muted)]">{o.kind}</p>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-12 text-[length:var(--step-small)]">
          <Link className="link" href="/">
            Voltar à galeria
          </Link>
        </p>
      </section>
    </main>
  );
}
