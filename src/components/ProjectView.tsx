"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { BASE, localize, type Media, type Project } from "@/data/projects";
import { plainClick } from "@/lib/click";
import { useLang, useT } from "@/lib/i18n";
import { backBox, deepOf, landStandIn, placeBox, standIn, startBackDive } from "./gallery/dive";
import { Depth, Expand, FadeUp, FocusRows, SplitReveal } from "./Motion";
import LoopVideo from "./LoopVideo";

const ObjectStage = dynamic(() => import("./gallery/ObjectStage"), { ssr: false });

type Mini = { slug: string; name: string; cover: string; kind: string; kindEn: string; color: string };

function Figure({ m, color, turn = 0 }: { m: Media; color: string; turn?: number }) {
  const media =
    m.type === "video" ? (
      <LoopVideo src={m.src} poster={m.poster} label={m.alt} className="aspect-video w-full" />
    ) : m.portrait ? (
      <div className="flex justify-center px-6 py-[clamp(32px,5vw,72px)]" style={{ background: `color-mix(in srgb, ${color} 55%, #000)` }}>
        <img src={m.src} alt={m.alt} loading="lazy" className="max-h-[78svh] w-auto max-w-full rounded-[18px]" />
      </div>
    ) : (
      <img src={m.src} alt={m.alt} loading="lazy" className="w-full" />
    );
  return (
    <Depth turn={turn} className={m.wide ? "md:col-span-2" : ""}>
      <figure>
        {media}
        {m.caption && <figcaption className="mt-3 max-w-[60ch] text-[length:var(--step-small)] text-[var(--muted)]">{m.caption}</figcaption>}
      </figure>
    </Depth>
  );
}

export default function ProjectView({ project, others }: { project: Project; others: Mini[] }) {
  const lang = useLang();
  const t = useT();
  const p = localize(project, lang);
  const hero = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    // Lenis keeps its own target: without this, leftover momentum would drag the new page down
    (window as unknown as { lenis?: { scrollTo: (y: number, o: object) => void } }).lenis?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.getElementById("back-clone")?.remove();
      return;
    }
    // Picks up where the previous page's full-screen transition ends: the picture fills the screen, then makes room for the title.
    gsap.fromTo(hero.current, { minHeight: "92svh" }, { minHeight: "42svh", duration: 1.3, ease: "expo.inOut", delay: 0.1, clearProps: "minHeight" });
    const img = hero.current!.querySelector("img");
    // the full-screen picture left by the gallery (or another project) glides onto this cover instead of fading over it
    const stop = landStandIn(hero.current!, img);
    if (!stop) gsap.fromTo(img, { scale: 1.12 }, { scale: 1, duration: 1.8, ease: "expo.out" });
    return () => stop?.();
  });

  // the whole page stands in the project's own air, header included
  const deep = deepOf(p.color);
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--bg", deep);
    return () => void root.style.removeProperty("--bg");
  }, [deep]);

  const router = useRouter();
  const primary = p.links[0];
  const first = p.media[0];
  const page = useRef<HTMLElement>(null);

  // Going back to the gallery: the cover fades in over the page; the gallery then
  // starts inside this project's panel and pulls back out (HomeExperience reads "gallery-from").
  const going = useRef(false); // a transition to another page is on: more clicks must not start a second one
  useEffect(() => {
    going.current = false;
    sessionStorage.setItem("gallery-from", p.slug);
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || !plainClick(e)) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank") return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname !== `${BASE}/` || url.hash === "#sobre") return;
      e.preventDefault();
      e.stopPropagation();
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return router.push("/");
      if (going.current) return;
      going.current = true;
      router.prefetch("/");
      window.dispatchEvent(new CustomEvent("cursor", { detail: "" }));
      // 1) if the page is scrolled, it rises back to the top; 2) the big picture there morphs into the
      // gallery panel while the camera pulls back; the gallery picks the same tween up after the route change
      const go = () => {
        const r = hero.current?.getBoundingClientRect();
        const from = r && r.bottom > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
        const back = startBackDive(p.slug, p.cover, from);
        const el = standIn(p.cover, deepOf(p.color));
        const field = el.querySelector<HTMLElement>("[data-field]")!;
        gsap.fromTo(field, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power1.in" });
        const follow = () => placeBox(el, backBox(back, innerWidth, innerHeight));
        follow();
        gsap.ticker.add(follow);
        window.setTimeout(() => {
          gsap.ticker.remove(follow);
          router.push("/");
        }, 360);
      };
      const lenis = (window as unknown as { lenis?: { scrollTo: (y: number, o: object) => void } }).lenis;
      if (window.scrollY > 4 && lenis) {
        lenis.scrollTo(0, {
          duration: gsap.utils.clamp(0.6, 1.2, window.scrollY / 3500),
          easing: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
          force: true,
          lock: true, // a wheel tick on the way up would cancel the trip and leave the link dead
          onComplete: go,
        });
      } else {
        window.scrollTo(0, 0);
        go();
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [p.slug, p.cover, p.color, router]);

  // Same move as the gallery: the card's picture grows to fill the screen, then the next page takes over.
  const openProject = (e: React.MouseEvent<HTMLAnchorElement>, slug: string, color: string) => {
    if (!plainClick(e)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    if (going.current) return;
    going.current = true;
    window.dispatchEvent(new CustomEvent("cursor", { detail: "" }));
    const el = e.currentTarget.querySelector<HTMLElement>("[data-card-img]")!;
    const r = el.getBoundingClientRect();
    const clone = el.cloneNode(true) as HTMLElement;
    Object.assign(clone.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, zIndex: "80", margin: "0", objectFit: "cover" });
    document.body.appendChild(clone);
    router.prefetch(`/projetos/${slug}/`);
    gsap.to(clone, {
      left: 0,
      top: 0,
      width: window.innerWidth,
      height: window.innerHeight,
      duration: 1,
      ease: "expo.inOut",
      onComplete: () => {
        placeBox(standIn(clone.getAttribute("src") ?? "", deepOf(color)), { x: 0, y: 0, w: innerWidth, h: innerHeight });
        clone.remove();
        router.push(`/projetos/${slug}/`);
      },
    });
  };

  return (
    <main ref={page} className="relative z-20 bg-[var(--bg)] [--muted:#b9b7b2]" style={{ "--bg": deep, "--surface": `color-mix(in srgb, ${deep} 90%, #fff)` } as React.CSSProperties}>
      {/* hero */}
      <div className="flex min-h-svh flex-col pt-[calc(var(--margin)*2+1.75rem)]">
        <div ref={hero} className="relative min-h-[42svh] flex-1 overflow-hidden" style={{ background: p.color }}>
          <img src={p.cover} alt={`${p.name}: ${t("capa", "cover")}`} className={`absolute inset-0 h-full w-full ${p.heroFit === "contain" ? "object-contain" : "object-cover"}`} />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 px-[var(--margin)] pb-[var(--margin)] pt-6">
          <SplitReveal as="h1" text={p.name} delay={0.3} className="display title-fit" />
          <div className="flex max-w-[34ch] flex-col items-start gap-4 pb-[0.4em]">
            <SplitReveal as="p" text={p.tagline} delay={0.5} className="text-[length:var(--step-lead)] leading-[1.15]" />
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <a href={primary.href} className="btn">
                {primary.label}
              </a>
              <p className="text-[length:var(--step-small)] text-[var(--muted)]">
                {p.kind}, {p.year}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* overview: the object this project has in the gallery, up close, with the words beside it */}
      <section aria-labelledby="sobre-projeto" className="grid px-[var(--margin)] pb-[clamp(64px,8vw,140px)] pt-[clamp(72px,8vw,140px)] lg:grid-cols-[1.25fr_1fr] lg:gap-[var(--margin)]">
        <div className="order-2 -mx-[var(--margin)] h-[clamp(320px,92vw,520px)] lg:sticky lg:top-0 lg:order-1 lg:mr-0 lg:h-svh">
          <ObjectStage slugs={[p.slug]} />
        </div>
        <div className="order-1 flex flex-col justify-center lg:order-2 lg:min-h-svh">
          <SplitReveal as="h2" id="sobre-projeto" onScroll text={t(`Sobre o ${p.name}`, `About ${p.name}`)} className="text-[length:var(--step-head)] font-semibold leading-[0.95] tracking-[-0.03em]" />
          <FadeUp className="mt-10 flex max-w-[48ch] flex-col gap-6">
            {p.body.map((t, i) => (
              <p key={i} className={i === 0 ? "text-[length:clamp(1.25rem,1.1rem+0.7vw,1.75rem)] leading-[1.35]" : "leading-[1.6]"}>
                {t}
              </p>
            ))}
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-8 gap-y-2">
              <dt className="text-[var(--muted)]">{t("Tipo", "Type")}</dt>
              <dd>{p.kind}</dd>
              <dt className="text-[var(--muted)]">{t("Plataformas", "Platforms")}</dt>
              <dd>{p.platforms}</dd>
              <dt className="text-[var(--muted)]">{t("Feito com", "Built with")}</dt>
              <dd>{p.stack.join(", ")}</dd>
              {p.basedOn && (
                <>
                  <dt className="text-[var(--muted)]">{t("Baseado em", "Based on")}</dt>
                  <dd>
                    <a className="link" href={p.basedOn.href}>
                      {p.basedOn.name}
                    </a>
                    {t(", de ", ", by ")}
                    {p.basedOn.by}
                  </dd>
                </>
              )}
            </dl>
          </FadeUp>
        </div>
      </section>

      {/* first picture: opens to the full width */}
      {first && (
        <Expand>
          <figure>
            {first.type === "video" ? (
              <LoopVideo src={first.src} poster={first.poster} label={first.alt} className="aspect-video w-full" />
            ) : first.portrait ? (
              <div className="flex justify-center px-6 py-[clamp(40px,6vw,96px)]" style={{ background: `color-mix(in srgb, ${p.color} 55%, #000)` }}>
                <img src={first.src} alt={first.alt} loading="lazy" className="max-h-[84svh] w-auto max-w-full rounded-[18px]" />
              </div>
            ) : (
              <img src={first.src} alt={first.alt} loading="lazy" className="w-full" />
            )}
            {first.caption && <figcaption className="px-[var(--margin)] pt-4 text-[length:var(--step-small)]">{first.caption}</figcaption>}
          </figure>
        </Expand>
      )}

      {/* features */}
      <section aria-labelledby="o-que-faz" className="px-[var(--margin)] py-[clamp(96px,12vw,200px)]">
        <h2 id="o-que-faz" className="text-[length:var(--step-lead)]">
          {t("O que faz", "What it does")}
        </h2>
        <FocusRows className="mt-[clamp(40px,5vw,72px)] flex flex-col gap-[clamp(40px,5.5vw,88px)]">
          {p.features.map((f) => (
            <li key={f.title} className="grid gap-4 md:grid-cols-[1.6fr_1fr] md:items-baseline md:gap-[var(--margin)]">
              <h3 className="text-[length:clamp(2rem,1rem+4.2vw,5rem)] font-semibold leading-[0.98] tracking-[-0.03em]">{f.title}</h3>
              <p className="max-w-[40ch] leading-[1.55]">{f.text}</p>
            </li>
          ))}
        </FocusRows>
      </section>

      {/* rest of the pictures */}
      {p.media.length > 1 && (
        <section aria-label={t(`Mais imagens do ${p.name}`, `More images of ${p.name}`)} className="grid gap-[var(--margin)] px-[var(--margin)] md:grid-cols-2">
          {p.media.slice(1).map((m, i) => (
            <Figure key={m.src} turn={i % 2 ? 14 : -14} m={p.media.length === 2 ? { ...m, wide: true } : m} color={p.color} />
          ))}
        </section>
      )}

      {/* how it works */}
      <section aria-labelledby="como" className="grid gap-12 px-[var(--margin)] py-[clamp(96px,12vw,200px)] md:grid-cols-[1fr_1.4fr] md:gap-[var(--margin)]">
        <h2 id="como" className="text-[length:var(--step-head)] font-semibold leading-[0.95] tracking-[-0.03em]">
          {p.how.title}
        </h2>
        <FadeUp className="flex max-w-[56ch] flex-col gap-6">
          <p className="text-[length:clamp(1.25rem,1.1rem+0.5vw,1.5rem)] leading-[1.4]">{p.how.text}</p>
          {p.how.steps && (
            <ol className="flex list-decimal flex-col gap-3 pl-6 leading-[1.55] marker:text-[var(--muted)]">
              {p.how.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
            {p.links.map((l, i) => (
              <a key={l.href} href={l.href} className={i === 0 ? "btn" : "link"}>
                {l.label}
              </a>
            ))}
          </div>
        </FadeUp>
      </section>

      {/* other projects: a small index, not a second hero */}
      <nav aria-labelledby="outros" className="bg-[var(--surface)] px-[var(--margin)] py-[clamp(64px,7vw,112px)]">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="outros" className="text-[length:var(--step-lead)]">
            {t("Outros projetos", "Other projects")}
          </h2>
          <Link className="link text-[length:var(--step-small)]" href="/">
            {t("Voltar à galeria", "Back to the gallery")}
          </Link>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-[var(--margin)] md:grid-cols-5">
          {others.map((o) => (
            <li key={o.slug}>
              <Link
                href={`/projetos/${o.slug}/`}
                className="group block"
                onClick={(e) => openProject(e, o.slug, o.color)}
                onMouseEnter={() => window.dispatchEvent(new CustomEvent("cursor", { detail: t("Abrir", "Open") }))}
                onMouseLeave={() => window.dispatchEvent(new CustomEvent("cursor", { detail: "" }))}
              >
                <div className="aspect-[16/10] overflow-hidden bg-[var(--bg)]">
                  <img data-card-img src={o.cover} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                </div>
                <p className="mt-3 font-semibold transition-colors group-hover:text-[var(--accent)]">{o.name}</p>
                <p className="text-[length:var(--step-small)] text-[var(--muted)]">{t(o.kind, o.kindEn)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
