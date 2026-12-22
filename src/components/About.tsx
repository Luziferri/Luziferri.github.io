"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { useT } from "@/lib/i18n";
import Making from "./Making";
import { Expand, FadeUp, ScrubWords, SplitReveal } from "./Motion";
import Services from "./Services";
import type { Repo } from "@/lib/github";
import { asset, CONTACT } from "@/data/projects";
import LoopVideo from "./LoopVideo";

const Pile = dynamic(() => import("./gallery/Pile"), { ssr: false });

export default function About({ others, total }: { others: Repo[]; total: number }) {
  const t = useT();
  const card = useRef<HTMLDivElement>(null);
  // arrives from the gallery as a rounded card that grows to the full page (scroll-linked, so the header link plays it too)
  useGSAP(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = card.current!;
    gsap.fromTo(
      el,
      { scale: 0.84, borderRadius: 56, yPercent: 0 },
      { scale: 1, borderRadius: 0, ease: "none", transformOrigin: "50% 0%", scrollTrigger: { trigger: el, start: "top bottom", end: "top 8%", scrub: true } },
    );
    gsap.fromTo(
      el.querySelector("#sobre"),
      { yPercent: 6, opacity: 0.4 },
      { yPercent: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top 10%", scrub: true } },
    );
  });
  const contact = CONTACT.email ? `mailto:${CONTACT.email}` : CONTACT.github;

  return (
    <div ref={card} className="relative z-20 overflow-clip bg-[var(--surface)]" style={{ transformOrigin: "50% 0%" }}>
      {/* about: statement left, the person right, then the facts across the page */}
      <section id="sobre" aria-labelledby="sobre-h" className="px-[var(--margin)] pb-[clamp(64px,7vw,120px)] pt-[clamp(120px,14vw,220px)]">
        <div className="grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-[var(--margin)]">
          <div>
            <SplitReveal as="h2" id="sobre-h" onScroll text={t("Do problema à app publicada", "From problem to published app")} className="max-w-[13ch] text-[length:var(--step-head)] font-semibold leading-[0.95] tracking-[-0.03em]" />
            <ScrubWords
              className="mt-10 max-w-[30ch] text-[length:var(--step-lead)] leading-[1.25]"
              text={t(
                "Neve no ambiente de trabalho, um binder de cartas, aulas sem pagar ao minuto, o stock de uma loja.",
                "Snow on the desktop, a card binder, lectures without paying by the minute, a shop's stock.",
              )}
            />
          </div>
          <FadeUp className="flex max-w-[46ch] flex-col gap-5 lg:pt-4">
            <p className="text-[length:clamp(1.15rem,1rem+0.4vw,1.35rem)] leading-[1.45]">
              {t(
                "Sou o Ricardo, programador. Desenho e desenvolvo aplicações de ponta a ponta: a ideia, a interface, o código e a publicação.",
                "I'm Ricardo, a developer. I design and build applications end to end: the idea, the interface, the code and the release.",
              )}
            </p>
            <p className="leading-[1.6]">
              {t(
                "Escrevo em Swift para o Mac, JavaScript para o browser e o Android, e Python quando é preciso um servidor. Quase tudo começa num problema real e acaba publicado, com o código aberto.",
                "I write Swift for the Mac, JavaScript for the browser and Android, and Python when a server is needed. Almost everything starts with a real problem and ends up published, with open source code.",
              )}
            </p>
            <p className="leading-[1.6] text-[var(--muted)]">
              {total > 0 ? t(`${total} repositórios públicos no GitHub.`, `${total} public repositories on GitHub.`) : t("Os repositórios estão no GitHub.", "The repositories are on GitHub.")}
            </p>
          </FadeUp>
        </div>

        <FadeUp className="mt-[clamp(80px,10vw,160px)] flex flex-wrap items-end justify-between gap-x-[var(--margin)] gap-y-12">
          {[
            ["6", t("apps publicadas, todas em uso", "published apps, all in use"), "text-[clamp(7rem,21vw,22rem)]"],
            ["4", t("plataformas: macOS, Windows, Android e browser", "platforms: macOS, Windows, Android and the browser"), "text-[clamp(5rem,13vw,14rem)]"],
            ["100%", t("do código aberto no GitHub", "of the code open on GitHub"), "text-[clamp(4rem,9vw,10rem)]"],
          ].map(([n, label, size]) => (
            <div key={label}>
              <p className={`display -ml-[0.05em] leading-[0.75] ${size}`}>{n}</p>
              <p className="mt-6 max-w-[24ch] leading-[1.4]">{label}</p>
            </div>
          ))}
        </FadeUp>
      </section>

      <Making />

      <Expand className="mt-[clamp(80px,10vw,160px)]">
        <figure>
          <LoopVideo src={asset("snowglade/demo.mp4")} poster={asset("snowglade/demo-poster.jpg")} label={t("Snowglade: neve a acumular no topo das janelas", "Snowglade: snow piling up on top of windows")} className="aspect-video w-full" />
          <figcaption className="px-[var(--margin)] py-4 text-[length:var(--step-small)]">{t("Snowglade a correr num Mac: a neve assenta no topo das janelas.", "Snowglade running on a Mac: the snow settles on top of the windows.")}</figcaption>
        </figure>
      </Expand>

      <Services />

      {others.length > 0 && (
        <section aria-labelledby="mais-h" className="px-[var(--margin)] pt-[clamp(96px,12vw,200px)]">
          <SplitReveal as="h2" id="mais-h" onScroll text={t("Mais no GitHub", "More on GitHub")} className="text-[length:var(--step-lead)]" />
          <FadeUp className="mt-8 grid gap-x-[var(--margin)] sm:grid-cols-2">
            {others.map((r) => (
              <a key={r.name} href={r.html_url} className="group mb-2 flex items-baseline justify-between gap-6 bg-[var(--bg)] px-5 py-4 transition-colors hover:bg-[var(--ink)] hover:text-[var(--bg)]">
                <span className="font-semibold">{r.name}</span>
                <span className="truncate text-[length:var(--step-small)] opacity-70">{r.description ?? r.language ?? ""}</span>
              </a>
            ))}
          </FadeUp>
        </section>
      )}

      {/* the close: a real invitation, then the name across the page */}
      <footer id="contacto" aria-labelledby="contacto-h" className="overflow-clip px-[var(--margin)] pb-[var(--margin)] pt-[clamp(96px,10vw,160px)]">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr] md:items-end md:gap-[var(--margin)]">
          <SplitReveal as="h2" id="contacto-h" onScroll text={t("Tem um projeto em mente?", "Have a project in mind?")} className="max-w-[12ch] text-[length:var(--step-head)] font-semibold leading-[0.95] tracking-[-0.03em]" />
          <FadeUp className="flex max-w-[40ch] flex-col items-start gap-6">
            <p className="leading-[1.55]">
              {t(
                "Uma app para o Mac, uma ferramenta interna ou um produto para a web. Conte-me o problema e respondo com uma proposta.",
                "A Mac app, an internal tool or a product for the web. Tell me the problem and I'll reply with a proposal.",
              )}
            </p>
            <a href={contact} className="btn">
              {CONTACT.email ? t("Enviar um email", "Send an email") : t("Falar pelo GitHub", "Reach me on GitHub")}
            </a>
          </FadeUp>
        </div>

        {/* one object from each app lands on the name; the pointer pushes them about */}
        <div className="relative -mx-[var(--margin)] mt-6 h-[clamp(260px,34vw,560px)]">
          <div className="absolute inset-x-0 -bottom-[0.6vw] top-0">
            <Pile />
          </div>
        </div>
        <p className="display text-[length:calc((100vw-2*var(--margin))/6.5)] leading-[0.8]">Luziferri</p>
        <div className="mt-10 flex flex-wrap items-end justify-between gap-6 text-[length:var(--step-small)]">
          <nav aria-label={t("Rodapé", "Footer")} className="flex flex-wrap gap-x-8 gap-y-2">
            <Link className="link" href="/#projetos">
              {t("Projetos", "Work")}
            </Link>
            <Link className="link" href="/#sobre">
              {t("Sobre", "About")}
            </Link>
            <Link className="link" href="/#servicos">
              {t("Serviços", "Services")}
            </Link>
            <a className="link" href={CONTACT.github}>
              GitHub
            </a>
          </nav>
          <p className="text-[var(--muted)]" suppressHydrationWarning>© {new Date().getFullYear()} Ricardo</p>
        </div>
      </footer>
    </div>
  );
}
