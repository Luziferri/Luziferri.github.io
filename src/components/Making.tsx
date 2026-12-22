"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { asset } from "@/data/projects";
import { useT } from "@/lib/i18n";
import { deepOf } from "./gallery/dive";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// FloatPNG taken apart. Its idea is a layer over every other window, so the app itself is shown as layers: the idea,
// the interface, the code and the release, which close into the finished app.

// from src/main.js in github.com/Luziferri/floatpng
const CODE: [string, string][] = [
  ["const win = new BrowserWindow({", ""],
  ["  x: s.x, y: s.y, width, height,", ""],
  ["  transparent: true,", "k"],
  ["  frame: false,", ""],
  ["  hasShadow: false,", ""],
  ["  skipTaskbar: true,", ""],
  ["  alwaysOnTop: true,", "k"],
  ["  acceptFirstMouse: true,", ""],
  ["});", ""],
  ["pinToAllSpaces(win);", ""],
  ["win.setIgnoreMouseEvents(true, { forward: true });", "k"],
];

const GAP = 150; // px between layers when open

export default function Making() {
  const t = useT();
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ ok: "(prefers-reduced-motion: no-preference)", stacked: "(max-width: 1023px)" }, (ctx) => {
        if (!ctx.conditions!.ok) return;
        const q = gsap.utils.selector(root);
        const layers = q("[data-layer]");
        const steps = q("[data-step]");
        const gap = ctx.conditions!.stacked ? GAP * 0.42 : GAP;
        const tl = gsap.timeline({ defaults: { ease: "power2.inOut" }, scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.6 } });
        gsap.set(layers, { z: (i) => i * gap, opacity: (i) => (i ? 0 : 1) });
        gsap.set(steps, { opacity: (i) => (i ? 0 : 1), y: (i) => (i ? 40 : 0) });
        tl.fromTo(q("[data-tilt]"), { rotationX: 0, scale: 0.92 }, { rotationX: 54, scale: 0.66, duration: 0.8 }, 0.1);
        tl.fromTo(q("[data-turn]"), { rotation: 0, z: 0 }, { rotation: -36, z: -gap * 1.2, duration: 0.8 }, 0.1);
        layers.slice(1).forEach((el, k) => {
          const i = k + 1;
          tl.fromTo(el, { z: i * gap + gap * 4, opacity: 0 }, { z: i * gap, opacity: 1, duration: 0.6, ease: "power3.out" }, 0.55 + k * 0.75);
          tl.to(steps[k], { opacity: 0, y: -40, duration: 0.2, ease: "power1.in" }, 0.55 + k * 0.75);
          tl.to(steps[i], { opacity: 1, y: 0, duration: 0.25, ease: "power2.out" }, 0.72 + k * 0.75);
        });
        // closed again: four layers, one app
        tl.to(layers, { z: (i) => i * 2, duration: 0.9 }, 2.85);
        tl.to(q("[data-tilt]"), { rotationX: 0, scale: 1, duration: 0.9 }, 2.85);
        tl.to(q("[data-turn]"), { rotation: 0, z: 0, duration: 0.9 }, 2.85);
        tl.to({}, { duration: 0.25 });
      });
    },
    { scope: root },
  );

  const steps = [
    [t("A ideia", "The idea"), t("Começa numa frase. Se não couber numa, ainda não está pronta.", "It starts as one sentence. If it needs more, it isn't ready.")],
    [t("A interface", "The interface"), t("Desenho o ecrã antes do código: o que se vê, o que se toca e o que fica de fora.", "I design the screen before the code: what you see, what you touch and what stays out.")],
    [t("O código", "The code"), t("Escrevo só o que a ideia pede. Aqui, uma janela transparente por imagem.", "I write only what the idea asks for. Here, one transparent window per image.")],
    [t("A publicação", "The release"), t("Instaladores para Mac e Windows, e o código aberto no GitHub.", "Installers for Mac and Windows, and the code open on GitHub.")],
  ];

  const layer = "absolute inset-0 overflow-hidden motion-reduce:relative motion-reduce:inset-auto motion-reduce:aspect-[16/10]";
  const content: ReactNode[] = [
    <div key="idea" data-layer className={`${layer} flex items-end bg-[#ff8a5c] p-[6%] text-[#1b1a19]`}>
      <p className="max-w-[17ch] text-[clamp(2.1rem,4.1vw,4.2rem)] font-semibold leading-[0.98] tracking-[-0.03em]">{t("Um PNG a flutuar por cima de tudo.", "A PNG floating on top of everything.")}</p>
    </div>,
    <div key="ui" data-layer className={`${layer} bg-[#1b1a19]`}>
      <img src={asset("floatpng/panel.jpg")} alt={t("O painel do FloatPNG com três imagens", "The FloatPNG panel with three images")} loading="lazy" className="h-full w-full object-cover object-top" />
    </div>,
    <div key="code" data-layer data-ui className={`${layer} flex items-center bg-[#101418] px-[5%] text-[#c9d1d9]`}>
      <pre className="text-[clamp(0.56rem,1.35vw,1.3rem)] leading-[1.6]">
        <code>
          {CODE.map(([line, kind]) => (
            <span key={line} className={`block ${kind ? "font-semibold text-[#ff9d75]" : ""}`}>
              {line}
            </span>
          ))}
        </code>
      </pre>
    </div>,
    <div key="release" data-layer className={layer}>
      <img src={asset("floatpng/cover.jpg")} alt={t("FloatPNG a correr: três imagens a flutuar sobre o ambiente de trabalho", "FloatPNG running: three images floating over the desktop")} loading="lazy" className="h-full w-full object-cover" />
    </div>,
  ];

  return (
    <section ref={root} aria-labelledby="fazer-h" className="relative h-[480svh] motion-reduce:h-auto" style={{ background: deepOf("#ff8a5c") }}>
      <div className="sticky top-0 [@media(max-height:500px)]:!grid [@media(max-height:500px)]:!grid-cols-[1fr_1.3fr] [@media(max-height:500px)]:items-center [@media(max-height:500px)]:!pt-10 flex h-svh flex-col gap-8 overflow-clip px-[var(--margin)] pt-[13svh] lg:pt-16 motion-reduce:static motion-reduce:h-auto motion-reduce:py-24 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)] lg:items-center lg:gap-[var(--margin)]">
        <div className="relative z-10">
          <h2 id="fazer-h" className="text-[length:var(--step-lead)] leading-[1.1]">
            {t("Como se faz o FloatPNG", "How FloatPNG is made")}
          </h2>
          <ol className="mt-6 grid lg:mt-10">
            {steps.map(([title, text]) => (
              <li key={title} data-step className="[grid-area:1/1] motion-reduce:mb-8 motion-reduce:[grid-area:auto]">
                <h3 className="text-[length:var(--step-head)] font-semibold leading-[0.95] tracking-[-0.03em]">{title}</h3>
                <p className="mt-4 max-w-[32ch] leading-[1.5] lg:mt-6">{text}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="mx-auto w-full max-w-[calc((100svh-9rem)*1.6)] [perspective:1700px]">
          <div data-tilt className="[transform-style:preserve-3d]">
            <div data-turn className="relative aspect-square sm:aspect-[16/10] [transform-style:preserve-3d] motion-reduce:grid motion-reduce:aspect-auto motion-reduce:gap-[var(--margin)] motion-reduce:sm:grid-cols-2">
              {content}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
