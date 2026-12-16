"use client";

import Link from "next/link";
import { useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { useT } from "@/lib/i18n";
import { FadeUp, ScrubWords, SplitReveal, Wipe } from "./Motion";
import type { Repo } from "@/lib/github";
import { asset, CONTACT } from "@/data/projects";
import LoopVideo from "./LoopVideo";

type Service = { pt: [string, string]; en: [string, string]; stack: string; projects: { slug: string; name: string }[] };

// What I build, each line proven by the projects in the gallery.
const SERVICES: Service[] = [
  {
    pt: ["Apps nativas para Mac", "Utilitários em Swift que vivem no sistema: leves na bateria, sem pedir permissões que não precisam."],
    en: ["Native Mac apps", "Swift utilities that live in the system: light on battery, never asking for permissions they don't need."],
    stack: "Swift · AppKit",
    projects: [{ slug: "snowglade", name: "Snowglade" }],
  },
  {
    pt: ["Apps de desktop multiplataforma", "Uma base de código para macOS e Windows, com instaladores e atualizações."],
    en: ["Cross-platform desktop apps", "One codebase for macOS and Windows, with installers and updates."],
    stack: "Electron · React · SQLite",
    projects: [
      { slug: "lecturenote", name: "LectureNote" },
      { slug: "floatpng", name: "FloatPNG" },
    ],
  },
  {
    pt: ["Mobile e web", "Apps web que funcionam sem internet e chegam ao Android como app instalável."],
    en: ["Mobile and web", "Web apps that work offline and ship to Android as an installable app."],
    stack: "JavaScript · Capacitor",
    projects: [{ slug: "pocketbook", name: "Pocketbook" }],
  },
  {
    pt: ["Extensões de browser", "Extensões para o Chrome, publicadas na Chrome Web Store e usadas todos os dias."],
    en: ["Browser extensions", "Chrome extensions, published on the Chrome Web Store and used every day."],
    stack: "JavaScript · Manifest V3",
    projects: [{ slug: "poke-idle", name: "Poké Idle" }],
  },
  {
    pt: ["Sistemas internos e servidores", "Ferramentas de gestão para negócios, alojadas no próprio servidor e fechadas à internet."],
    en: ["Internal systems and servers", "Business tools, hosted on the client's own server and closed to the internet."],
    stack: "Python · Flask · Docker",
    projects: [{ slug: "erp-stock", name: "ERP Stock" }],
  },
];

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
      <section id="sobre" aria-labelledby="sobre-h" className="px-[var(--margin)] pb-[clamp(96px,12vw,200px)] pt-[clamp(120px,14vw,220px)]">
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

        <FadeUp className="mt-[clamp(64px,8vw,128px)] grid grid-cols-1 gap-y-10 sm:grid-cols-3 sm:gap-[var(--margin)]">
          {[
            ["6", t("apps publicadas, todas em uso", "published apps, all in use")],
            ["4", t("plataformas: macOS, Windows, Android e browser", "platforms: macOS, Windows, Android and the browser")],
            ["100%", t("do código aberto no GitHub", "of the code open on GitHub")],
          ].map(([n, label]) => (
            <div key={label} className="bg-[var(--bg)] p-[clamp(20px,2.4vw,36px)]">
              <p className="display text-[length:clamp(3rem,2rem+4vw,6.5rem)] leading-[0.85]">{n}</p>
              <p className="mt-4 max-w-[24ch] leading-[1.4]">{label}</p>
            </div>
          ))}
        </FadeUp>

        <div className="mt-[clamp(80px,10vw,160px)] grid gap-[var(--margin)] md:auto-rows-[clamp(240px,26vw,400px)] md:grid-cols-3">
          <Wipe className="md:col-span-2">
            <figure className="flex h-full flex-col">
              <LoopVideo src={asset("snowglade/demo.mp4")} poster={asset("snowglade/demo-poster.jpg")} label={t("Snowglade: neve a acumular no topo das janelas", "Snowglade: snow piling up on top of windows")} className="h-[56vw] min-h-0 flex-1 md:h-auto" />
              <figcaption className="mt-3 text-[length:var(--step-small)] text-[var(--muted)]">{t("Snowglade a correr num Mac.", "Snowglade running on a Mac.")}</figcaption>
            </figure>
          </Wipe>
          <Wipe>
            <figure className="flex h-full flex-col">
              <img src={asset("pocketbook/binder.jpg")} alt={t("Pocketbook: capa de um binder no browser", "Pocketbook: a binder cover in the browser")} loading="lazy" className="h-[56vw] w-full min-h-0 flex-1 object-cover md:h-auto" />
              <figcaption className="mt-3 text-[length:var(--step-small)] text-[var(--muted)]">{t("Pocketbook, um binder de cartas.", "Pocketbook, a card binder.")}</figcaption>
            </figure>
          </Wipe>
          <Wipe>
            <figure className="flex h-full flex-col">
              <img src={asset("erp-stock/stock.jpg")} alt={t("ERP Stock: lista de produtos de um fornecedor", "ERP Stock: a supplier's product list")} loading="lazy" className="h-[56vw] w-full min-h-0 flex-1 object-cover object-left-top md:h-auto" />
              <figcaption className="mt-3 text-[length:var(--step-small)] text-[var(--muted)]">{t("ERP Stock, em produção numa loja.", "ERP Stock, in production at a shop.")}</figcaption>
            </figure>
          </Wipe>
          <Wipe className="md:col-span-2">
            <figure className="flex h-full flex-col">
              <img src={asset("lecturenote/cover.jpg")} alt={t("LectureNote: lista de aulas gravadas", "LectureNote: list of recorded lectures")} loading="lazy" className="h-[56vw] w-full min-h-0 flex-1 object-cover object-left-top md:h-auto" />
              <figcaption className="mt-3 text-[length:var(--step-small)] text-[var(--muted)]">{t("LectureNote, com as aulas de um semestre.", "LectureNote, with a whole semester of lectures.")}</figcaption>
            </figure>
          </Wipe>
        </div>
      </section>

      {/* services: one row per kind of work, each pointing at the project that proves it */}
      <section id="servicos" aria-labelledby="servicos-h" className="bg-[var(--bg)] px-[var(--margin)] py-[clamp(96px,12vw,200px)]">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-[var(--margin)]">
          <div className="lg:sticky lg:top-[clamp(96px,10vw,140px)] lg:self-start">
            <SplitReveal as="h2" id="servicos-h" onScroll text={t("O que faço", "What I do")} className="text-[length:var(--step-head)] font-semibold leading-[0.95] tracking-[-0.03em]" />
            <p className="mt-6 max-w-[34ch] leading-[1.55] text-[var(--muted)]">
              {t("Cinco tipos de trabalho, cada um com uma app publicada que o prova.", "Five kinds of work, each backed by a published app.")}
            </p>
          </div>
          <ul className="flex flex-col">
            {SERVICES.map((s) => {
              const [title, text] = t(s.pt, s.en);
              return (
                <li key={s.stack} className="group -mx-4 px-4 py-7 transition-colors duration-300 hover:bg-[var(--surface)] md:py-9">
                  <FadeUp className="grid gap-3 md:grid-cols-[1fr_1fr] md:gap-8">
                    <h3 className="text-[length:var(--step-lead)] leading-[1.1]">{title}</h3>
                    <div className="flex flex-col gap-3">
                      <p className="leading-[1.55]">{text}</p>
                      <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[length:var(--step-small)]">
                        <span className="text-[var(--muted)]">{s.stack}</span>
                        {s.projects.map((p) => (
                          <Link key={p.slug} href={`/projetos/${p.slug}/`} className="link">
                            {p.name}
                          </Link>
                        ))}
                      </p>
                    </div>
                  </FadeUp>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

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
      <footer id="contacto" aria-labelledby="contacto-h" className="overflow-hidden px-[var(--margin)] pb-[var(--margin)] pt-[clamp(96px,10vw,160px)]">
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

        <div className="mt-[clamp(80px,10vw,160px)] flex flex-wrap items-end justify-between gap-6 pb-6 text-[length:var(--step-small)]">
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
        <SplitReveal as="p" onScroll text="Luziferri" className="display text-[14.6vw] leading-[0.8]" />
      </footer>
    </div>
  );
}
