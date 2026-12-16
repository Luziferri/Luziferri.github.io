"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { useT } from "@/lib/i18n";

// Plays once per page load (not on client-side navigations back to the home).
let played = false;
export const introPending = () => !played;

const NAME = "Ricardo";
const MIN_TIME = 1.9; // seconds the loader stays even if everything is cached

type Lenis = { stop: () => void; start: () => void };
const lenis = () => (window as unknown as { lenis?: Lenis }).lenis;

/**
 * First-open loader: the name rises letter by letter while a counter follows the real loading of the ring,
 * then the name flies into the header logo, the curtain lifts and the camera pushes into the ring (`start`).
 */
export default function Intro({ ready, start }: { ready: boolean; start: () => void }) {
  const t = useT();
  const root = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const progress = useRef({ v: 0 });
  const t0 = useRef(0);
  const leaving = useRef(false);
  const startRef = useRef(start);
  useLayoutEffect(() => {
    startRef.current = start;
  });

  const paint = () => {
    const v = progress.current.v;
    if (count.current) count.current.textContent = String(Math.round(v * 100)).padStart(3, "0");
    if (bar.current) bar.current.style.transform = `scaleX(${v})`;
  };

  function leave() {
    if (leaving.current || !root.current) return;
    leaving.current = true;
    const el = root.current;
    const w = word.current!;
    const logo = document.querySelector<HTMLElement>("header > a");
    const nav = document.querySelectorAll<HTMLElement>("header nav > *");
    gsap.killTweensOf(progress.current);

    // where the big name has to land: exactly on the header logo
    const a = w.getBoundingClientRect();
    const b = logo?.getBoundingClientRect();
    const fly = b ? { x: b.left - a.left, y: b.top - a.top, scale: b.width / a.width } : { x: 0, y: -a.bottom, scale: 1 };

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(logo, { opacity: 1 });
        el.remove();
        lenis()?.start();
      },
    });
    tl.to(progress.current, { v: 1, duration: 0.45, ease: "power2.inOut", onUpdate: paint })
      .to(el.querySelectorAll("[data-meta]"), { yPercent: -100, opacity: 0, duration: 0.5, ease: "power3.in", stagger: 0.04 }, "<0.25")
      .to(bar.current, { scaleY: 0, transformOrigin: "50% 100%", duration: 0.4, ease: "power3.in" }, "<")
      .addLabel("go", ">-0.05")
      // the curtain lifts while the name flies into the header
      .to(el.querySelector("[data-curtain]"), { yPercent: -100, duration: 1.25, ease: "expo.inOut" }, "go")
      .to(w, { x: fly.x, y: fly.y, scale: fly.scale, duration: 1.25, ease: "expo.inOut" }, "go")
      .add(() => startRef.current(), "go+=0.35")
      .to(nav, { yPercent: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.07 }, "go+=0.85");
  }

  // enter
  useLayoutEffect(() => {
    played = true;
    t0.current = performance.now();
    const el = root.current!;
    const logo = document.querySelector<HTMLElement>("header > a");
    const nav = document.querySelectorAll<HTMLElement>("header nav > *");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      leaving.current = true;
      gsap.to(el, { opacity: 0, duration: 0.35, onComplete: () => el.remove() });
      startRef.current();
      return;
    }
    lenis()?.stop();
    gsap.set(logo, { opacity: 0 });
    gsap.set(nav, { yPercent: -120, opacity: 0 });
    const letters = word.current!.querySelectorAll("[data-l]");
    gsap.fromTo(letters, { y: 0, yPercent: 110 }, { yPercent: 0, duration: 1.2, ease: "expo.out", stagger: 0.06, delay: 0.15 });
    gsap.fromTo(el.querySelectorAll("[data-meta]"), { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.08, delay: 0.35 });
    // crawls towards 90% on its own; the last stretch waits for the ring
    gsap.to(progress.current, { v: 0.9, duration: MIN_TIME, ease: "power2.out", onUpdate: paint });
    // never trap anyone behind the loader
    const safety = window.setTimeout(() => leave(), 7000);
    return () => window.clearTimeout(safety);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready || leaving.current) return;
    const wait = Math.max(0, MIN_TIME - (performance.now() - t0.current) / 1000);
    const id = window.setTimeout(leave, wait * 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  return (
    <div ref={root} className="fixed inset-0 z-[90]" aria-hidden>
      <div data-curtain className="absolute inset-0 flex flex-col justify-between bg-[var(--bg)] p-[var(--margin)]">
        <div className="flex justify-end gap-10 overflow-hidden pt-[0.15em] text-[length:var(--step-small)] text-[var(--muted)]">
          <span data-meta className="hidden md:block">{t("Desenvolvimento de software", "Software development")}</span>
          <span data-meta suppressHydrationWarning>{t("Portfólio", "Portfolio")} © {new Date().getFullYear()}</span>
        </div>
        <div className="flex items-end justify-between gap-6">
          <div className="overflow-hidden text-[length:var(--step-small)] text-[var(--muted)]">
            <p data-meta>{t("A preparar a galeria", "Loading the gallery")}</p>
          </div>
          <div className="overflow-hidden">
            <span ref={count} data-meta className="display block tabular-nums text-[length:clamp(3rem,2rem+5vw,7rem)]">
              000
            </span>
          </div>
        </div>
        <div ref={bar} className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[var(--ink)]" style={{ transform: "scaleX(0)" }} />
      </div>
      {/* the name sits above the curtain so it can travel to the header while the curtain goes */}
      <div className="pointer-events-none absolute inset-x-[var(--margin)] top-1/2 -translate-y-1/2">
        <div ref={word} className="display inline-flex origin-top-left overflow-hidden text-[length:16.5vw] leading-[0.9]" style={{ willChange: "transform" }}>
          {NAME.split("").map((c, i) => (
            <span key={i} data-l className="inline-block" style={{ transform: "translateY(110%)" }}>
              {c}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
