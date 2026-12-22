"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";

const FINE = "(hover: hover) and (pointer: fine)";

/** Dot + ring cursor. Anything can set a label with: window.dispatchEvent(new CustomEvent("cursor", { detail: "Ver" })) */
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");

  useEffect(() => {
    if (!window.matchMedia(FINE).matches) return;
    document.documentElement.classList.add("has-cursor");
    const dx = gsap.quickTo(dot.current, "x", { duration: 0.08 });
    const dy = gsap.quickTo(dot.current, "y", { duration: 0.08 });
    const rx = gsap.quickTo(ring.current, "x", { duration: 0.45, ease: "power3.out" });
    const ry = gsap.quickTo(ring.current, "y", { duration: 0.45, ease: "power3.out" });
    let placed = false;
    const move = (e: PointerEvent) => {
      if (!placed) {
        // appears where the pointer is, instead of waiting in the corner and flying in
        placed = true;
        gsap.set([dot.current, ring.current], { x: e.clientX, y: e.clientY, opacity: 1 });
      }
      dx(e.clientX);
      dy(e.clientY);
      rx(e.clientX);
      ry(e.clientY);
    };
    const onLabel = (e: Event) => setLabel((e as CustomEvent<string>).detail);
    const over = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest("a, button");
      ring.current?.classList.toggle("is-link", !!el);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerover", over);
    window.addEventListener("cursor", onLabel);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      window.removeEventListener("cursor", onLabel);
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100] hidden mix-blend-difference [@media(hover:hover)_and_(pointer:fine)]:block">
      <div ref={dot} className="absolute left-0 top-0 -ml-1 -mt-1 h-2 w-2 rounded-full bg-white opacity-0" />
      <div
        ref={ring}
        className={`cursor-ring opacity-0 absolute left-0 top-0 flex items-center justify-center rounded-full border border-white text-[13px] font-semibold uppercase tracking-[0.04em] text-white transition-[width,height,margin,background-color] duration-300 ${
          label ? "-ml-12 -mt-12 h-24 w-24 bg-white !text-black" : "-ml-5 -mt-5 h-10 w-10"
        }`}
      >
        {label}
      </div>
    </div>
  );
}
