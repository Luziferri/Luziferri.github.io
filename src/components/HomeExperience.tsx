"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { useProgress } from "@react-three/drei";
import type Lenis from "lenis";
import type { GalleryState } from "./gallery/Gallery";

const Gallery = dynamic(() => import("./gallery/Gallery"), { ssr: false });

type Item = { slug: string; name: string; kind: string; year: string; tagline: string; cover: string; color: string };

let webglCache: boolean | undefined;
const hasWebgl = () => {
  if (webglCache === undefined) {
    try {
      const c = document.createElement("canvas");
      webglCache = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webglCache = false;
    }
  }
  return webglCache;
};
const noop = () => () => {};

export default function HomeExperience({ items }: { items: Item[] }) {
  const router = useRouter();
  const n = items.length;
  const state = useRef<GalleryState>({ progress: 0, hover: -1, leaving: -1, reveal: 0, reduced: false });
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const ui = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [running, setRunning] = useState(true);
  const webgl = useSyncExternalStore(noop, hasWebgl, () => true);
  const { progress: loadProgress, active: loading } = useProgress();

  // --- scroll -> gallery progress, canvas fade, snapping
  useEffect(() => {
    state.current.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = -1;
    let offscreen = false;
    let snapTimer = 0;
    const geom = () => {
      const el = section.current!;
      const top = el.offsetTop;
      const span = el.offsetHeight - window.innerHeight;
      return { top, span };
    };
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!section.current) return;
      const { top, span } = geom();
      const t = Math.min(1, Math.max(0, (window.scrollY - top) / span));
      state.current.progress = t * (n - 1);
      const idx = Math.round(state.current.progress);
      if (idx !== last) {
        last = idx;
        setActive(idx);
      }
      if (intro.current) {
        const k = Math.min(1, state.current.progress / 0.35);
        intro.current.style.opacity = String(1 - k);
        intro.current.style.transform = `translateY(${-k * 40}px)`;
        intro.current.style.visibility = k >= 1 ? "hidden" : "visible";
      }
      if (stage.current) {
        const past = Math.min(1, Math.max(0, (window.scrollY - (top + span)) / (window.innerHeight * 0.6)));
        stage.current.style.opacity = String(1 - past);
        stage.current.style.visibility = past >= 1 ? "hidden" : "visible";
        if ((past >= 1) !== offscreen) {
          offscreen = past >= 1;
          setRunning(!offscreen);
        }
      }
    };
    raf = requestAnimationFrame(loop);
    const onScroll = () => {
      window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(() => {
        const lenis = (window as unknown as { lenis?: Lenis }).lenis;
        if (!section.current) return;
        const { top, span } = geom();
        const y = window.scrollY;
        if (!lenis || lenis.isScrolling || Math.abs(lenis.velocity) > 0.1 || y < top || y > top + span) return;
        const target = top + (Math.round(state.current.progress) / (n - 1)) * span;
        if (Math.abs(target - y) > 4) lenis.scrollTo(target, { duration: 0.9 });
      }, 450);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(snapTimer);
    };
  }, [n]);

  // --- intro: text is painted on the first frame and settles within ~1s; panels unfold once textures are in
  useGSAP(
    () => {
      if (state.current.reduced) return;
      gsap.from(ui.current!.querySelectorAll("[data-intro]"), { yPercent: 60, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.05 });
    },
    { scope: ui },
  );
  const introStarted = useRef(false);
  useEffect(() => {
    if (introStarted.current) return;
    if (webgl && (loadProgress < 100 || loading)) return;
    introStarted.current = true;
    if (state.current.reduced) {
      state.current.reveal = 1;
      return;
    }
    gsap.to(state.current, { reveal: 1, duration: 1.8, ease: "expo.out" });
  }, [loadProgress, loading, webgl]);

  // --- project name swap
  useEffect(() => {
    const root = names.current;
    if (!root) return;
    root.querySelectorAll<HTMLElement>("[data-name]").forEach((el, i) => {
      const chars = el.querySelectorAll("[data-c]");
      const show = i === active;
      if (show) el.style.visibility = "visible";
      gsap.to(chars, {
        onComplete: show ? undefined : () => void (el.style.visibility = "hidden"),
        y: show ? "0%" : i < active ? "-110%" : "110%",
        duration: state.current.reduced ? 0 : 0.9,
        ease: "expo.out",
        stagger: show ? 0.025 : 0,
        overwrite: true,
      });
    });
  }, [active]);

  const hover = (i: number) => {
    state.current.hover = i;
    document.body.style.cursor = i >= 0 ? "pointer" : "";
    window.dispatchEvent(new CustomEvent("cursor", { detail: i >= 0 ? "Ver" : "" }));
  };

  const open = (i: number, rect?: DOMRect) => {
    if (state.current.leaving >= 0) return;
    const item = items[i];
    const href = `/projetos/${item.slug}/`;
    if (state.current.reduced || !rect || !overlay.current) return router.push(href);
    state.current.leaving = i;
    window.dispatchEvent(new CustomEvent("cursor", { detail: "" }));
    const el = overlay.current;
    const img = el.querySelector("img")!;
    img.src = item.cover;
    gsap.set(el, { display: "block", left: rect.left, top: rect.top, width: rect.width, height: rect.height });
    gsap.to(ui.current, { opacity: 0, duration: 0.4 });
    router.prefetch(href);
    gsap.to(el, {
      left: 0,
      top: 0,
      width: window.innerWidth,
      height: window.innerHeight,
      duration: 1.05,
      ease: "expo.inOut",
      onComplete: () => router.push(href),
    });
  };

  const current = items[active];

  return (
    <>
      {/* transition overlay */}
      <div ref={overlay} className="fixed z-[80] hidden overflow-hidden" aria-hidden>
        <img src={items[0].cover} alt="" className="h-full w-full object-cover" />
      </div>

      <section id="projetos" ref={section} aria-label="Projetos" style={{ height: `${n * 85 + 15}svh` }} className="relative">
        <div ref={stage} className="fixed inset-0 z-0">
          {webgl && <Gallery covers={items.map((p) => p.cover)} state={state} onOpen={open} onHover={hover} running={running} />}
        </div>

        <div ref={ui} className="pointer-events-none sticky top-0 z-10 h-svh">
          <div ref={intro} className="pointer-events-auto absolute left-[var(--margin)] top-[calc(var(--margin)+52px)]">
            <div className="overflow-hidden">
              <h1 data-intro className="text-[length:clamp(2.25rem,1.2rem+2.6vw,3.5rem)] font-semibold leading-[1] tracking-[-0.03em] md:whitespace-nowrap">
                Ricardo faz apps pequenas
              </h1>
            </div>
            <div className="overflow-hidden">
              <p data-intro className="mt-2 text-[length:var(--step-body)] text-[var(--muted)]">
                Para o Mac, o telemóvel e o browser. Seis delas, aqui.
              </p>
            </div>
          </div>

          {/* fallback without WebGL: a plain list of covers */}
          {!webgl && (
            <div className="pointer-events-auto absolute inset-x-[var(--margin)] top-[30%] grid grid-cols-2 gap-3 md:grid-cols-3">
              {items.map((p) => (
                <Link key={p.slug} href={`/projetos/${p.slug}/`}>
                  <img src={p.cover} alt={p.name} className="aspect-[16/10] w-full object-cover" />
                </Link>
              ))}
            </div>
          )}

          <div className="absolute bottom-[var(--margin)] left-[var(--margin)] right-[var(--margin)] flex items-end justify-between gap-6">
            <div className="min-w-0">
              <div className="overflow-hidden">
                <p data-intro className="mb-3 flex gap-4 text-[length:var(--step-small)] text-[var(--muted)]">
                  <span>{current.kind}</span>
                  <span>{current.year}</span>
                </p>
              </div>
              <div ref={names} className="relative h-[0.9em] title-fit leading-[0.9] md:text-[length:min(var(--step-mega),8.6vw)]">
                {items.map((p, i) => (
                  <Link
                    key={p.slug}
                    href={`/projetos/${p.slug}/`}
                    data-name
                    tabIndex={i === active ? 0 : -1}
                    aria-hidden={i !== active}
                    className={`display absolute left-0 top-0 flex overflow-hidden whitespace-nowrap ${i === active ? "pointer-events-auto" : "pointer-events-none"}`}
                    style={{ visibility: i === 0 ? "visible" : "hidden" }}
                    onClick={(e) => {
                      e.preventDefault();
                      open(i);
                    }}
                  >
                    {p.name.split("").map((c, k) => (
                      <span key={k} data-c className="inline-block" style={{ transform: `translateY(${i === 0 ? 0 : 110}%)` }}>
                        {c === " " ? " " : c}
                      </span>
                    ))}
                  </Link>
                ))}
              </div>
              <div className="overflow-hidden">
                <p data-intro className="mt-4 max-w-[34ch] text-[length:var(--step-body)]">
                  {current.tagline}
                </p>
              </div>
              <div data-intro className="mt-6">
                <Link
                  href={`/projetos/${current.slug}/`}
                  className="btn pointer-events-auto"
                  onClick={(e) => {
                    e.preventDefault();
                    open(active);
                  }}
                >
                  Ver {current.name}
                </Link>
              </div>
            </div>

            <div className="hidden shrink-0 flex-col items-end gap-5 text-right md:flex">
              <ol data-intro className="pointer-events-auto flex flex-col items-end gap-1 text-[length:var(--step-small)]" aria-label="Todos os projetos">
                {items.map((p, i) => (
                  <li key={p.slug}>
                    <Link
                      href={`/projetos/${p.slug}/`}
                      className={`transition-colors hover:text-[var(--ink)] ${i === active ? "text-[var(--ink)]" : "text-[var(--muted)]"}`}
                    >
                      {p.name}
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <p data-intro className="absolute bottom-[var(--margin)] left-1/2 hidden -translate-x-1/2 text-[length:var(--step-small)] text-[var(--muted)] md:block">
            Faz scroll ou clica numa imagem
          </p>
        </div>
      </section>
    </>
  );
}
