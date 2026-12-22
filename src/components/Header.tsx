"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { plainClick } from "@/lib/click";
import { setLang, useLang, useT, type Lang } from "@/lib/i18n";

export default function Header() {
  const lang = useLang();
  const t = useT();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // hides while reading down, comes back on the way up; gets a solid ground once it sits over text
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const gallery = document.getElementById("projetos");
      const overGallery = !!gallery && y < gallery.offsetTop + gallery.offsetHeight - window.innerHeight * 0.6;
      setSolid(y > 8 && !overGallery);
      if (Math.abs(y - last) > 6) {
        setHidden(y > last && y > 160 && !overGallery);
        last = y;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // on the home page the section links travel there smoothly, long enough for the gallery-to-about transition to play
  const travel = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    const lenis = (window as unknown as { lenis?: { scrollTo: (t: HTMLElement | number, o?: object) => void } }).lenis;
    if (!target || !plainClick(e)) return; // another page: let the link navigate
    e.preventDefault();
    history.replaceState(null, "", `#${id}`);
    if (!lenis || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return target.scrollIntoView();
    if (id === "projetos") return lenis.scrollTo(0, { duration: 1.6, easing: (x: number) => 1 - Math.pow(1 - x, 4), force: true });
    const y = target.getBoundingClientRect().top + window.scrollY;
    const runUp = y - window.innerHeight * 1.15; // the last stretch is where the gallery hands over to "Sobre"
    const finish = () => lenis.scrollTo(y, { duration: 1.9, easing: (x: number) => 1 - Math.pow(1 - x, 3), force: true });
    if (window.scrollY < runUp - 10) {
      // 1) cross the gallery quickly, gathering speed; 2) slow down through the transition
      lenis.scrollTo(runUp, { duration: Math.min(1.1, Math.max(0.5, (runUp - window.scrollY) / 4000)), easing: (x: number) => x * x, force: true, onComplete: finish });
    } else finish();
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 flex items-center justify-between p-[var(--margin)] text-[length:var(--step-small)] text-[var(--ink)] transition-[transform,background-color] duration-500 ease-[cubic-bezier(0.7,0,0.2,1)] ${hidden ? "-translate-y-full" : ""} ${solid ? "bg-[var(--bg)]" : ""}`}
    >
      <Link href="/" className="display text-[length:var(--step-body)]">
        Ricardo
      </Link>
      <nav aria-label={t("Principal", "Main")} className="flex items-center gap-3 sm:gap-6 md:gap-10">
        <Link className="link" href="/#projetos" onClick={(e) => travel(e, "projetos")}>
          {t("Projetos", "Work")}
        </Link>
        <Link className="link" href="/#sobre" onClick={(e) => travel(e, "sobre")}>
          {t("Sobre", "About")}
        </Link>
        <a className="link" href="https://github.com/Luziferri">
          GitHub
        </a>
        <div role="group" aria-label={t("Língua", "Language")} className="flex items-center gap-1.5">
          {(["pt", "en"] as Lang[]).map((l, i) => (
            <span key={l} className="flex items-center gap-1.5">
              {i > 0 && (
                <span aria-hidden className="text-[var(--muted)]">
                  /
                </span>
              )}
              <button
                type="button"
                lang={l}
                aria-pressed={lang === l}
                onClick={() => setLang(l)}
                className={`uppercase transition-colors ${lang === l ? "text-[var(--ink)]" : "text-[var(--muted)] hover:text-[var(--ink)]"}`}
              >
                {l}
              </button>
            </span>
          ))}
        </div>
      </nav>
    </header>
  );
}
