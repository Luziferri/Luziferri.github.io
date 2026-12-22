"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const NO_MOTION = "(prefers-reduced-motion: reduce)";

/** Words rise out of a mask, on load or when scrolled into view. */
export function SplitReveal({
  text,
  as = "p",
  className,
  delay = 0,
  onScroll = false,
  id,
}: {
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  className?: string;
  delay?: number;
  onScroll?: boolean;
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia(NO_MOTION).matches) return;
      const words = ref.current!.querySelectorAll<HTMLElement>("[data-w]");
      gsap.fromTo(
        words,
        { yPercent: 115, rotate: 4 },
        {
          yPercent: 0,
          rotate: 0,
          duration: 1.1,
          ease: "expo.out",
          stagger: 0.045,
          delay,
          scrollTrigger: onScroll ? { trigger: ref.current, start: "top 88%", once: true } : undefined,
        },
      );
    },
    { scope: ref, dependencies: [text], revertOnUpdate: true },
  );
  const Tag = as;
  return (
    <Tag ref={ref as never} className={className} id={id} aria-label={text}>
      {text.split(" ").map((w, i) => (
      <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-top -mb-[0.08em]">
        <span data-w className="inline-block will-change-transform">
          {w}
          {" "}
        </span>
      </span>
    ))}
    </Tag>
  );
}

/** Children rise and fade in, staggered, when the block enters the viewport. */
export function FadeUp({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia(NO_MOTION).matches) return;
      gsap.from(ref.current!.children, {
        y: 40,
        opacity: 0,
        duration: 1,
        ease: "power3.out",
        stagger: 0.08,
        delay,
        scrollTrigger: { trigger: ref.current, start: "top 90%", once: true },
      });
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/** A statement whose words light up as it scrolls through the screen. */
export function ScrubWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia(NO_MOTION).matches) return;
      gsap.fromTo(
        ref.current!.querySelectorAll("span"),
        { opacity: 0.16 },
        { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: ref.current, start: "top 80%", end: "bottom 45%", scrub: true } },
      );
    },
    { scope: ref, dependencies: [text], revertOnUpdate: true },
  );
  return (
    <p ref={ref} className={className}>
      {text.split(" ").map((w, i) => (
        <span key={i}>{w} </span>
      ))}
    </p>
  );
}

/** Moves its content against the scroll; `speed` is the share of its height it travels. */
export function Parallax({ children, className, speed = 0.12 }: { children: ReactNode; className?: string; speed?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia(NO_MOTION).matches) return;
      gsap.fromTo(
        ref.current!.firstElementChild,
        { yPercent: -speed * 100, scale: 1 + speed },
        { yPercent: speed * 100, scale: 1 + speed, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } },
      );
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={`overflow-hidden ${className ?? ""}`}>
      {children}
    </div>
  );
}

/** A picture that stands up out of the page as it scrolls in, while what is inside it drifts at its own rate. */
export function Depth({ children, className, turn = 0 }: { children: ReactNode; className?: string; turn?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia(NO_MOTION).matches) return;
      const el = ref.current!;
      const plane = el.firstElementChild!;
      gsap.fromTo(
        plane,
        { transformPerspective: 1100, rotationX: 38, rotationY: turn, z: -260, yPercent: 10 },
        { transformPerspective: 1100, rotationX: 0, rotationY: 0, z: 0, yPercent: 0, ease: "power2.out", transformOrigin: "50% 100%", scrollTrigger: { trigger: el, start: "top bottom", end: "top 38%", scrub: 0.6 } },
      );
      const img = el.querySelector("[data-drift]");
      if (img) gsap.fromTo(img, { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/** Clip-path wipe from the bottom when it enters the viewport. */
export function Wipe({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia(NO_MOTION).matches) return;
      gsap.fromTo(
        ref.current,
        { clipPath: "inset(100% 0% 0% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: ref.current, start: "top 85%", once: true } },
      );
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/** A picture that starts small and tilted, and has taken the whole width by the time it reaches the middle. */
export function Expand({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia(NO_MOTION).matches) return;
      const el = ref.current!;
      gsap.fromTo(
        el.firstElementChild,
        { transformPerspective: 1300, rotationX: 34, scale: 0.6, yPercent: 6 },
        { transformPerspective: 1300, rotationX: 0, scale: 1, yPercent: 0, ease: "power1.out", scrollTrigger: { trigger: el, start: "top bottom", end: "center 52%", scrub: 0.5 } },
      );
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={`overflow-clip ${className ?? ""}`}>
      {children}
    </div>
  );
}

/** Rows that come forward and light up as they cross the middle of the screen, and step back once passed. */
export function FocusRows({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia(NO_MOTION).matches) return;
      for (const row of Array.from(ref.current!.children)) {
        gsap
          .timeline({ defaults: { ease: "none", transformPerspective: 900 }, scrollTrigger: { trigger: row, start: "top 92%", end: "bottom 12%", scrub: 0.4 } })
          .fromTo(row, { opacity: 0.2, rotationX: -38, z: -140, transformOrigin: "0% 50%" }, { opacity: 1, rotationX: 0, z: 0, duration: 0.36 })
          .to(row, { opacity: 1, duration: 0.3 })
          .to(row, { opacity: 0.25, rotationX: 24, z: -100, duration: 0.34 });
      }
    },
    { scope: ref },
  );
  return (
    <ul ref={ref} className={className}>
      {children}
    </ul>
  );
}
