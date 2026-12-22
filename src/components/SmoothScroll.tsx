"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Lenis driven by GSAP's ticker so ScrollTrigger and smooth scroll share one clock.
export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({ lerp: 0.1 });
    (window as unknown as { lenis?: Lenis }).lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    // lazy pictures and the language switch change the page's height: every scroll effect below has to be measured again
    let height = document.body.offsetHeight;
    let wait = 0;
    const grown = new ResizeObserver(() => {
      if (Math.abs(document.body.offsetHeight - height) < 2) return;
      height = document.body.offsetHeight;
      window.clearTimeout(wait);
      wait = window.setTimeout(() => ScrollTrigger.refresh(true), 150);
    });
    grown.observe(document.body);

    return () => {
      grown.disconnect();
      window.clearTimeout(wait);
      gsap.ticker.remove(raf);
      lenis.destroy();
      delete (window as unknown as { lenis?: Lenis }).lenis;
    };
  }, []);

  return <>{children}</>;
}
