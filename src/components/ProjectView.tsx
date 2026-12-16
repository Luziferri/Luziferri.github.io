"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { BASE, localize, type Media, type Project } from "@/data/projects";
import { useLang, useT } from "@/lib/i18n";
import { backBox, landStandIn, placeBox, standIn, startBackDive } from "./gallery/dive";
import { FadeUp, SplitReveal, Wipe } from "./Motion";
import LoopVideo from "./LoopVideo";

type Mini = { slug: string; name: string; cover: string; kind: string; kindEn: string };

function Figure({ m, color }: { m: Media; color: string }) {
  const media =
    m.type === "video" ? (
      <LoopVideo src={m.src} poster={m.poster} label={m.alt} className="aspect-video w-full" />
    ) : m.portrait ? (
      <div className="flex justify-center px-6 py-[clamp(32px,5vw,72px)]" style={{ background: color }}>
        <img src={m.src} alt={m.alt} loading="lazy" className="max-h-[78svh] w-auto max-w-full rounded-[18px]" />
      </div>
    ) : (
      <img src={m.src} alt={m.alt} loading="lazy" className="w-full" />
    );
  return (
    <Wipe className={m.wide ? "md:col-span-2" : ""}>
      <figure>
        {media}
        {m.caption && <figcaption className="mt-3 max-w-[60ch] text-[length:var(--step-small)] text-[var(--muted)]">{m.caption}</figcaption>}
      </figure>
    </Wipe>
  );
}

export default function ProjectView({ project, others }: { project: Project; others: Mini[] }) {
  const lang = useLang();
  const t = useT();
  const p = localize(project, lang);
  const hero = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    window.scrollTo(0, 0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.getElementById("back-clone")?.remove();
      return;
    }
    // Picks up where the previous page's full-screen transition ends: the picture fills the screen, then makes room for the title.
    gsap.fromTo(hero.current, { minHeight: "92svh" }, { minHeight: "50svh", duration: 1.3, ease: "expo.inOut", delay: 0.1, clearProps: "minHeight" });
    const img = hero.current!.querySelector("img");
    // the full-screen picture left by the gallery (or another project) glides onto this cover instead of fading over it
    const stop = landStandIn(hero.current!, img);
    if (!stop) gsap.fromTo(img, { scale: 1.12 }, { scale: 1, duration: 1.8, ease: "expo.out" });
    return () => stop?.();
  });

  const router = useRouter();
  const primary = p.links[0];
  const page = useRef<HTMLElement>(null);

  // Going back to the gallery: the cover fades in over the page; the gallery then
  // starts inside this project's panel and pulls back out (HomeExperience reads "gallery-from").
  useEffect(() => {
    sessionStorage.setItem("gallery-from", p.slug);
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank") return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname !== `${BASE}/` || url.hash === "#sobre") return;
      e.preventDefault();
      e.stopPropagation();
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return router.push("/");
      router.prefetch("/");
      window.dispatchEvent(new CustomEvent("cursor", { detail: "" }));
      // 1) if the page is scrolled, it rises back to the top; 2) the big picture there morphs into the
      // gallery panel while the camera pulls back; the gallery picks the same tween up after the route change
      const go = () => {
        const r = hero.current?.getBoundingClientRect();
        const from = r && r.bottom > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
        const back = startBackDive(p.slug, p.cover, from);
        const el = standIn(p.cover);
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
          onComplete: go,
        });
      } else {
        window.scrollTo(0, 0);
        go();
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [p.slug, p.cover, router]);

  // Same move as the gallery: the card's picture grows to fill the screen, then the next page takes over.
  const openProject = (e: React.MouseEvent<HTMLAnchorElement>, slug: string) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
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
        placeBox(standIn(clone.getAttribute("src") ?? ""), { x: 0, y: 0, w: innerWidth, h: innerHeight });
        clone.remove();
        router.push(`/projetos/${slug}/`);
      },
    });
  };

  return (
    <main ref={page} className="relative z-20 bg-[var(--bg)]">
      {/* hero */}
      <div className="flex min-h-svh flex-col pt-[calc(var(--margin)*2+1.75rem)]">
        <div ref={hero} className="relative min-h-[50svh] flex-1 overflow-hidden" style={{ background: p.color }}>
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

      {/* overview */}
      <section aria-labelledby="sobre-projeto" className="grid gap-12 px-[var(--margin)] py-[clamp(96px,12vw,200px)] md:grid-cols-[1fr_1.4fr] md:gap-[var(--margin)]">
        <div>
          <h2 id="sobre-projeto" className="text-[length:var(--step-head)] font-semibold leading-[0.95] tracking-[-0.03em]">
            {t(`Sobre o ${p.name}`, `About ${p.name}`)}
          </h2>
          <FadeUp className="mt-10 flex flex-col gap-6 text-[length:var(--step-small)]">
            <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2">
              <dt className="text-[var(--muted)]">{t("Tipo", "Type")}</dt>
              <dd>{p.kind}</dd>
              <dt className="text-[var(--muted)]">{t("Plataformas", "Platforms")}</dt>
              <dd>{p.platforms}</dd>
              <dt className="text-[var(--muted)]">{t("Feito com", "Built with")}</dt>
              <dd>{p.stack.join(", ")}</dd>
            </dl>
          </FadeUp>
        </div>
        <FadeUp className="flex max-w-[52ch] flex-col gap-6 md:pt-3">
          {p.body.map((t, i) => (
            <p key={i} className={i === 0 ? "text-[length:clamp(1.25rem,1.1rem+0.5vw,1.5rem)] leading-[1.4]" : "leading-[1.6]"}>
              {t}
            </p>
          ))}
        </FadeUp>
      </section>

      {/* first picture, large */}
      {p.media[0] && (
        <div className="px-[var(--margin)]">
          <Figure m={{ ...p.media[0], wide: true }} color={p.color} />
        </div>
      )}

      {/* features */}
      <section aria-labelledby="o-que-faz" className="px-[var(--margin)] py-[clamp(96px,12vw,200px)]">
        <h2 id="o-que-faz" className="text-[length:var(--step-head)] font-semibold leading-[0.95] tracking-[-0.03em]">
          {t("O que faz", "What it does")}
        </h2>
        <FadeUp className="mt-[clamp(40px,5vw,72px)] grid gap-x-[var(--margin)] gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {p.features.map((f) => (
            <div key={f.title} className="max-w-[40ch]">
              <h3 className="text-[length:var(--step-lead)] leading-[1.1]">{f.title}</h3>
              <p className="mt-3 leading-[1.55] text-[var(--muted)]">{f.text}</p>
            </div>
          ))}
        </FadeUp>
      </section>

      {/* rest of the pictures */}
      {p.media.length > 1 && (
        <section aria-label={t(`Mais imagens do ${p.name}`, `More images of ${p.name}`)} className="grid gap-[var(--margin)] px-[var(--margin)] md:grid-cols-2">
          {p.media.slice(1).map((m) => (
            <Figure key={m.src} m={p.media.length === 2 ? { ...m, wide: true } : m} color={p.color} />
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
                onClick={(e) => openProject(e, o.slug)}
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
