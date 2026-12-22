"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import type { GalleryState } from "./gallery/Gallery";
import Intro, { introPending } from "./Intro";
import { plainClick } from "@/lib/click";
import { useLang, useT } from "@/lib/i18n";
import { hasWebgl } from "@/lib/webgl";
import { MORPH, panelBox, backBox, diveAt, deepOf, placeBox, standIn, startBackDive, takeBackDive } from "./gallery/dive";

const Gallery = dynamic(() => import("./gallery/Gallery"), { ssr: false });

type Item = { slug: string; name: string; kind: string; year: string; tagline: string; cover: string; color: string; en: { kind: string; tagline: string } };

const wantsStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const noop = () => () => {};

export default function HomeExperience({ items }: { items: Item[] }) {
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const n = items.length;
  const { slugs, covers, colors } = useMemo(() => ({ slugs: items.map((p) => p.slug), covers: items.map((p) => p.cover), colors: items.map((p) => p.color) }), [items]);
  const state = useRef<GalleryState>({ progress: 0, hover: -1, leaving: -1, reveal: 0, reduced: false, dive: 0 });
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const ui = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [running, setRunning] = useState(true);
  const webgl = useSyncExternalStore(noop, hasWebgl, () => true);
  // set by the gallery once it has drawn its first frames with every texture (useProgress is global and stays at 100 after the first visit)
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  // first open of the site: the loader (Intro) holds the ring back and hands over with `playIn`
  const [showIntro] = useState(introPending);

  const returnTo = useRef(-1); // set while coming back from a project

  // --- scroll -> gallery progress, canvas fade
  useEffect(() => {
    state.current.reduced = wantsStill();
    let raf = 0;
    let last = -1;
    let offscreen = false;
    let exiting = false;
    const geom = () => {
      const el = section.current!;
      const top = el.offsetTop;
      const span = Math.max(1, el.offsetHeight - window.innerHeight);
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
        // leaving for "Sobre": the camera pulls back at speed (streaks + warp) while the ring shrinks into the dark
        const k = Math.min(1, Math.max(0, (window.scrollY - (top + span)) / window.innerHeight));
        const s = state.current;
        if (!s.reduced && s.leaving < 0 && returnTo.current < 0 && (k > 0 || exiting)) {
          exiting = k > 0;
          const e = k * k * (3 - 2 * k);
          s.dive = -1.1 * e;
          stage.current.style.transform = e > 0 ? `scale(${1 - 0.12 * e})` : "";
          if (ui.current) ui.current.style.opacity = String(1 - Math.min(1, k * 1.8));
        }
        stage.current.style.visibility = past >= 1 ? "hidden" : "visible";
        if ((past >= 1) !== offscreen) {
          offscreen = past >= 1;
          setRunning(!offscreen);
        }
      }
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [n]);

  // --- navigation: the ring turns horizontally, so it also answers to horizontal gestures
  // (drag, trackpad swipe, arrow keys). Scroll stays the single source of truth: every gesture moves the scroll.
  type LenisLike = { scrollTo: (y: number, o?: object) => void; targetScroll: number };
  const lenisOf = () => (window as unknown as { lenis?: LenisLike }).lenis;
  const step = () => {
    const sec = section.current!;
    return (sec.offsetHeight - window.innerHeight) / Math.max(1, n - 1);
  };
  const goTo = (i: number) => {
    const k = Math.max(0, Math.min(n - 1, i));
    const y = section.current!.offsetTop + step() * k;
    const l = lenisOf();
    if (l) l.scrollTo(y, { duration: 1.1, easing: (x: number) => 1 - Math.pow(1 - x, 4), force: true });
    else window.scrollTo({ top: y, behavior: state.current.reduced ? "auto" : "smooth" });
  };
  const goToRef = useRef(goTo);
  const label = useRef("");
  const dragLabel = t("Arrastar", "Drag");
  useLayoutEffect(() => {
    goToRef.current = goTo;
    label.current = dragLabel;
  });
  const dragged = useRef(false);
  const inStage = useRef(false);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const inGallery = () => {
      const sec = section.current;
      return !!sec && window.scrollY < sec.offsetTop + sec.offsetHeight - window.innerHeight * 0.5;
    };
    const scrollNow = () => lenisOf()?.targetScroll ?? window.scrollY;
    const setScroll = (y: number) => {
      const l = lenisOf();
      if (l) l.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    };
    // where the ring settles after a gesture: the nearest project, nudged in the direction it was thrown
    const settle = (dir: number) => goToRef.current(Math.round(state.current.progress + dir * 0.28));

    // drag (mouse, pen, touch): a drag across ~40% of the screen moves one project
    let down: { x: number; y: number; scroll: number; id: number } | null = null;
    let lastDx = 0;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || state.current.leaving >= 0) return;
      down = { x: e.clientX, y: e.clientY, scroll: scrollNow(), id: e.pointerId };
      lastDx = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x;
      if (!dragged.current) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - down.y)) return;
        dragged.current = true;
        el.setPointerCapture(e.pointerId);
        document.documentElement.classList.add("is-dragging");
      }
      lastDx = dx;
      // like the sideways wheel: a drag turns the ring but never pulls the page into "Sobre"
      const top = section.current!.offsetTop;
      const end = Math.max(down.scroll, top + step() * (n - 1));
      setScroll(Math.min(end, Math.max(top, down.scroll - dx * (step() / (window.innerWidth * 0.4)))));
    };
    const onUp = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      down = null;
      if (!dragged.current) return;
      document.documentElement.classList.remove("is-dragging");
      settle(lastDx < 0 ? 1 : -1);
      // the click that ends a drag must not open a project
      window.setTimeout(() => (dragged.current = false), 0);
    };

    // trackpad / horizontal wheel: sideways swipes turn the ring too, then it settles on a project
    // Vertical scroll always wins: a vertical wheel cancels any pending settle and, for a moment, sideways input is
    // ignored (trackpad momentum keeps sending deltaX after the fingers have moved on to scrolling down).
    let idle = 0;
    let swipeDir = 0;
    let lastVertical = -1e9;
    const onWheel = (e: WheelEvent) => {
      const ax = Math.abs(e.deltaX);
      const ay = Math.abs(e.deltaY);
      if (ay > ax) {
        if (ay > 2) {
          lastVertical = e.timeStamp;
          window.clearTimeout(idle);
        }
        return;
      }
      if (!inGallery() || ax < ay * 1.2 || ax < 1 || e.timeStamp - lastVertical < 350) return;
      e.preventDefault();
      swipeDir = Math.sign(e.deltaX);
      // sideways turns the ring only between the first and the last project, never into the exit towards "Sobre"
      const top = section.current!.offsetTop;
      const end = top + step() * (n - 1);
      setScroll(Math.min(end, Math.max(top, scrollNow() + e.deltaX * (step() / (window.innerWidth * 0.5)))));
      window.clearTimeout(idle);
      idle = window.setTimeout(() => settle(swipeDir), 140);
    };

    // arrow keys
    const onKey = (e: KeyboardEvent) => {
      if (!inGallery() || state.current.leaving >= 0 || e.altKey || e.metaKey || e.ctrlKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        goToRef.current(Math.round(state.current.progress) + (e.key === "ArrowRight" ? 1 : -1));
      }
    };

    // the cursor says "Drag" over the ring, "View" over a panel
    const enter = () => {
      inStage.current = true;
      if (state.current.hover < 0) window.dispatchEvent(new CustomEvent("cursor", { detail: label.current }));
    };
    const leave = () => {
      inStage.current = false;
      if (state.current.hover < 0) window.dispatchEvent(new CustomEvent("cursor", { detail: "" }));
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(idle);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  // --- coming back from a project: start inside its panel (cover full screen), then pull back out
  useLayoutEffect(() => {
    const from = sessionStorage.getItem("gallery-from");
    sessionStorage.removeItem("gallery-from");
    const clone = document.getElementById("back-clone");
    let back = takeBackDive();
    const slug = back?.slug ?? from;
    const i = slug ? items.findIndex((p) => p.slug === slug) : -1;
    const reduced = wantsStill();
    // on a fresh load the loader opens the page, even if a project was the last thing seen in this tab
    if (i < 0 || showIntro || location.hash === "#sobre" || reduced || !webgl) {
      if (clone) gsap.to(clone, { opacity: 0, duration: 0.4, onComplete: () => clone.remove() });
      return;
    }
    back ??= startBackDive(items[i].slug, items[i].cover, null); // browser back button: no click on the project page
    const b = back;
    const el = standIn(b.cover, deepOf(items[i].color));
    placeBox(el, backBox(b, innerWidth, innerHeight));
    returnTo.current = i;
    const s = state.current;
    s.leaving = i;
    s.dive = diveAt(b);
    s.reveal = 1;
    gsap.set(ui.current, { opacity: 0 });
    const sec = section.current!;
    const jump = () => {
      const y = sec.offsetTop + ((sec.offsetHeight - window.innerHeight) * i) / Math.max(1, n - 1);
      (window as unknown as { lenis?: { scrollTo: (y: number, o: object) => void } }).lenis?.scrollTo(y, { immediate: true, force: true });
      window.scrollTo(0, y);
    };
    jump();
    requestAnimationFrame(jump);
    let covering = true;
    let released = false;
    const morphEnd = b.from ? MORPH : 0;
    const tick = () => {
      s.dive = diveAt(b);
      if (covering) {
        // the stand-in holds the panel's exact shape and place until the gallery has drawn it
        placeBox(el, backBox(b, innerWidth, innerHeight));
        if (readyRef.current && b.t >= morphEnd) {
          covering = false;
          el.remove();
        }
      }
      if (!released && !covering && b.t > Math.max(morphEnd, 0.5)) {
        released = true;
        jump();
        s.leaving = -1;
        returnTo.current = -1;
        gsap.to(ui.current, { opacity: 1, duration: 0.7 });
        const letters = names.current?.querySelectorAll<HTMLElement>(`[data-name]:nth-child(${i + 1}) [data-c]`);
        if (letters) gsap.fromTo(letters, { y: "110%" }, { y: "0%", duration: 0.9, stagger: 0.025, ease: "expo.out" });
      }
      if (released && b.t >= 1) gsap.ticker.remove(tick);
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      // React may run this effect again (Strict Mode): hand the pull-back to the next run instead of losing it
      if (!released) (window as unknown as { __backDive?: typeof b }).__backDive = b;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- intro: text is painted on the first frame and settles within ~1s; panels unfold once textures are in
  useGSAP(
    () => {
      if (wantsStill() || showIntro) return;
      gsap.from(ui.current!.querySelectorAll("[data-intro]"), { yPercent: 60, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.05 });
    },
    { scope: ui },
  );
  const introStarted = useRef(false);
  useEffect(() => {
    if (introStarted.current || showIntro) return;
    if (webgl && !ready) return;
    introStarted.current = true;
    if (returnTo.current >= 0) return; // the pull-back is driving the camera
    if (state.current.reduced) {
      state.current.reveal = 1;
      return;
    }
    gsap.to(state.current, { reveal: 1, duration: 1.8, ease: "expo.out" });
  }, [ready, webgl]);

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
    window.dispatchEvent(new CustomEvent("cursor", { detail: i >= 0 ? t("Ver", "View") : inStage.current ? label.current : "" }));
  };

  const open = (i: number, rect?: DOMRect) => {
    const s = state.current;
    if (s.leaving >= 0 || dragged.current) return;
    const item = items[i];
    const href = `/projetos/${item.slug}/`;
    // the browser's back button must return to the gallery, not to a "#sobre" visited before
    if (location.hash) history.replaceState(null, "", location.pathname);
    if (s.reduced) return router.push(href);
    router.prefetch(href);
    s.leaving = i;
    s.hover = -1;
    document.body.style.cursor = "";
    window.dispatchEvent(new CustomEvent("cursor", { detail: "" }));
    const el = overlay.current!;
    el.querySelector("img")!.src = item.cover;
    // the name leaves upwards, letter by letter, then the rest of the UI
    const letters = names.current?.querySelectorAll<HTMLElement>(`[data-name]:nth-child(${active + 1}) [data-c]`);
    if (letters) gsap.to(letters, { y: "-110%", duration: 0.55, stagger: 0.025, ease: "power3.in" });
    gsap.to(ui.current, { opacity: 0, duration: 0.45, delay: 0.25 });

    if (!webgl) {
      // no WebGL: grow a copy of the cover from where it was to the whole screen
      const r = rect ?? new DOMRect(window.innerWidth * 0.2, window.innerHeight * 0.2, window.innerWidth * 0.6, window.innerHeight * 0.6);
      gsap.set(el, { display: "block", opacity: 1, left: r.left, top: r.top, width: r.width, height: r.height });
      gsap.to(el, {
        left: 0,
        top: 0,
        width: window.innerWidth,
        height: window.innerHeight,
        duration: 1.05,
        ease: "expo.inOut",
        onComplete: () => {
          placeBox(standIn(item.cover, deepOf(item.color)), { x: 0, y: 0, w: innerWidth, h: innerHeight });
          router.push(href);
        },
      });
      return;
    }
    // camera dive: a short wind-up, then it accelerates straight into the panel until it fills the screen
    gsap
      .timeline({
        onComplete: () => {
          // the panel now covers the screen; a still copy of it, cut exactly like the panel, bridges the route change
          const bridge = standIn(item.cover, deepOf(item.color));
          placeBox(bridge, panelBox(1, innerWidth, innerHeight));
          router.push(href);
          // the project page takes the bridge over and moves it onto its own cover (see ProjectView)
        },
      })
      .to(s, { dive: -0.09, duration: 0.45, ease: "power2.out" })
      .to(s, { dive: 1, duration: 1.05, ease: "power4.in" });
  };

  // the camera starts further back and pushes into the ring while the panels unfold
  useLayoutEffect(() => {
    if (!showIntro || wantsStill()) return;
    state.current.dive = -0.55;
    gsap.set(ui.current!.querySelectorAll("[data-intro]"), { yPercent: 60, opacity: 0 });
    gsap.set(names.current!.querySelectorAll("[data-name]:first-child [data-c]"), { y: "110%" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const playIn = () => {
    const s = state.current;
    // asked directly: the loader can call this before the effect that fills `s.reduced`
    if (wantsStill()) {
      s.reveal = 1;
      s.dive = 0;
      return; // nothing was hidden, so there is nothing to bring in
    }
    gsap.to(s, { dive: 0, duration: 2.8, ease: "expo.out" });
    gsap.to(s, { reveal: 1, duration: 2.4, ease: "expo.out", delay: 0.15 });
    gsap.to(names.current!.querySelectorAll(`[data-name]:nth-child(${active + 1}) [data-c]`), { y: "0%", duration: 1.1, stagger: 0.035, ease: "expo.out", delay: 0.55 });
    gsap.to(ui.current!.querySelectorAll("[data-intro]"), { yPercent: 0, opacity: 1, duration: 1.1, ease: "expo.out", stagger: 0.07, delay: 0.7 });
  };

  const current = lang === "en" ? { ...items[active], ...items[active].en } : items[active];

  return (
    <>
      {showIntro && <Intro ready={ready || !webgl || !running} start={playIn} />}
      {/* transition overlay */}
      <div ref={overlay} className="fixed z-[80] hidden overflow-hidden" aria-hidden>
        <img src={items[0].cover} alt="" className="h-full w-full object-cover" />
      </div>

      <section id="projetos" ref={section} aria-label={t("Projetos", "Work")} style={{ height: webgl ? `${n * 85 + 15}svh` : "100svh" }} className="relative">
        <div ref={stage} className="fixed inset-0 z-0 touch-pan-y select-none">
          {webgl && <Gallery slugs={slugs} covers={covers} colors={colors} onReady={() => {
                readyRef.current = true;
                setReady(true);
              }} state={state} onOpen={open} onHover={hover} running={running} />}
        </div>

        <div ref={ui} className="pointer-events-none sticky top-0 z-10 h-svh [--muted:#b9b7b2]">
          <div ref={intro} className="pointer-events-auto absolute left-[var(--margin)] right-[var(--margin)] top-[calc(var(--margin)+44px)]">
            <div className="overflow-hidden">
              <h1 data-intro className="text-[length:clamp(1.5rem,1rem+1.1vw,2rem)] font-semibold leading-[1.05] tracking-[-0.02em] xl:whitespace-nowrap">
                {t("Software para Mac, Windows, mobile e web.", "Software for Mac, Windows, mobile and web.")}
              </h1>
            </div>
            <div className="overflow-hidden">
              <p data-intro className="[@media(max-height:500px)]:hidden mt-1.5 max-w-[60ch] text-[length:var(--step-small)] text-[var(--muted)]">
                {t("Desenho e desenvolvimento de aplicações, do conceito à publicação.", "Application design and development, from concept to release.")}
              </p>
            </div>
          </div>

          {/* fallback without WebGL: a plain list of covers */}
          {!webgl && (
            <div className="pointer-events-auto absolute inset-x-[var(--margin)] top-[24%] grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3">
              {items.map((p) => (
                <Link key={p.slug} href={`/projetos/${p.slug}/`}>
                  <img src={p.cover} alt={p.name} className="aspect-[16/10] max-h-[27svh] w-full object-cover" />
                  <p className="mt-2 font-semibold">{p.name}</p>
                </Link>
              ))}
            </div>
          )}

          <div className={`absolute bottom-[var(--margin)] left-[var(--margin)] right-[var(--margin)] items-end justify-between gap-6 ${webgl ? "flex" : "hidden"}`}>
            <div className="min-w-0">
              {/* phones: where you are in the ring, and that it swipes */}
              <div data-intro className="pointer-events-auto mb-4 flex items-center gap-3 md:hidden">
                <div className="flex items-center">
                  {items.map((p, i) => (
                    <button key={p.slug} type="button" onClick={() => goTo(i)} aria-label={p.name} aria-current={i === active ? "true" : undefined} className="px-[3px] py-3">
                      <span className={`block h-[2px] rounded-full transition-all duration-500 ${i === active ? "w-8 bg-[var(--ink)]" : "w-3 bg-[var(--muted)] opacity-50"}`} />
                    </button>
                  ))}
                </div>
                <span className="text-[length:var(--step-small)] text-[var(--muted)]">{t("Desliza para o lado", "Swipe sideways")}</span>
              </div>
              <div className="overflow-hidden">
                <p data-intro className="mb-3 flex gap-4 text-[length:var(--step-small)] text-[var(--muted)]">
                  <span>{current.kind}</span>
                  <span>{current.year}</span>
                </p>
              </div>
              <div ref={names} className="relative h-[0.9em] title-fit leading-[0.9] [@media(max-height:500px)]:!text-[15svh] md:text-[length:min(var(--step-mega),8.6vw)]">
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
                      if (!plainClick(e)) return;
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
                <p data-intro className="[@media(max-height:500px)]:hidden mt-4 max-w-[34ch] text-[length:var(--step-body)]">
                  {current.tagline}
                </p>
              </div>
              <div data-intro className="[@media(max-height:500px)]:mt-4 mt-6">
                <Link
                  href={`/projetos/${current.slug}/`}
                  className="btn pointer-events-auto"
                  onClick={(e) => {
                    if (!plainClick(e)) return;
                    e.preventDefault();
                    open(active);
                  }}
                >
                  {t("Ver", "View")} {current.name}
                </Link>
              </div>
            </div>

            <div className="hidden shrink-0 flex-col items-end gap-5 text-right md:flex">
              <ol data-intro className="pointer-events-auto flex flex-col items-end gap-1 text-[length:var(--step-small)]" aria-label={t("Todos os projetos", "All projects")}>
                {items.map((p, i) => (
                  <li key={p.slug}>
                    <Link
                      href={`/projetos/${p.slug}/`}
                      aria-current={i === active ? "true" : undefined}
                      className={`group/i inline-flex items-center gap-2 transition-colors hover:text-[var(--ink)] ${i === active ? "text-[var(--ink)]" : "text-[var(--muted)]"}`}
                      onClick={(e) => {
                        if (!plainClick(e)) return;
                        e.preventDefault();
                        if (i === active) open(i);
                        else goTo(i);
                      }}
                    >
                      <span aria-hidden className={`h-px bg-current transition-all duration-500 ${i === active ? "w-6" : "w-0 group-hover/i:w-3"}`} />
                      {p.name}
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div data-intro className={`absolute bottom-[var(--margin)] left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 ${webgl ? "md:flex" : ""}`}>
            <div className="pointer-events-auto flex items-center gap-4">
              <button type="button" onClick={() => goTo(active - 1)} disabled={active === 0} aria-label={t("Projeto anterior", "Previous project")} className="nav-arrow">
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M10 3 5 8l5 5" />
                </svg>
              </button>
              <div className="flex items-center">
                {items.map((p, i) => (
                  <button key={p.slug} type="button" onClick={() => goTo(i)} aria-label={p.name} aria-current={i === active ? "true" : undefined} className="group/s px-[3px] py-3">
                    <span className={`block h-[2px] rounded-full transition-all duration-500 ${i === active ? "w-10 bg-[var(--ink)]" : "w-4 bg-[var(--muted)] opacity-50 group-hover/s:opacity-100"}`} />
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => goTo(active + 1)} disabled={active === n - 1} aria-label={t("Próximo projeto", "Next project")} className="nav-arrow">
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="m6 3 5 5-5 5" />
                </svg>
              </button>
            </div>
            <p className="text-[length:var(--step-small)] text-[var(--muted)]">{t("Arrasta, faz scroll ou usa as setas", "Drag, scroll or use the arrow keys")}</p>
          </div>
        </div>
      </section>
    </>
  );
}
