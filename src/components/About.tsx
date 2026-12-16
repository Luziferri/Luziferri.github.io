"use client";

import { useT } from "@/lib/i18n";
import { FadeUp, ScrubWords, SplitReveal, Wipe } from "./Motion";
import type { Repo } from "@/lib/github";
import { asset } from "@/data/projects";
import LoopVideo from "./LoopVideo";

export default function About({ others, total }: { others: Repo[]; total: number }) {
  const t = useT();
  return (
    <div className="relative z-20 bg-[var(--bg)]">
      <section id="sobre" aria-labelledby="sobre-h" className="px-[var(--margin)] pb-[clamp(96px,14vw,200px)] pt-[clamp(120px,16vw,240px)]">
        <SplitReveal as="h2" id="sobre-h" onScroll text={t("Faço as apps de que preciso", "I build the apps I need")} className="max-w-[14ch] text-[length:var(--step-head)] font-semibold leading-[0.95] tracking-[-0.03em]" />
        <ScrubWords
          className="mt-10 max-w-[38ch] text-[length:var(--step-lead)] leading-[1.25]"
          text={t("Neve no ambiente de trabalho, um binder de cartas, aulas sem pagar ao minuto, o stock de uma loja.", "Snow on the desktop, a card binder, lectures without paying by the minute, a shop's stock.")}
        />
        <div className="mt-[clamp(64px,8vw,120px)] grid gap-10 md:grid-cols-[1fr_1fr] md:gap-[var(--margin)]">
          <FadeUp className="flex max-w-[44ch] flex-col gap-5 md:col-start-2">
            <p>
              {t(
                "Sou o Ricardo. Escrevo em Swift para o Mac, JavaScript para o browser e o Android, e Python quando é preciso um servidor. Quase tudo começa num problema meu e acaba publicado, de código aberto.",
                "I'm Ricardo. I write Swift for the Mac, JavaScript for the browser and Android, and Python when a server is needed. Almost everything starts with a problem of my own and ends up published, open source.",
              )}
            </p>
            <p className="text-[var(--muted)]">
              {total > 0 ? t(`${total} repositórios públicos no GitHub.`, `${total} public repositories on GitHub.`) : t("Os repositórios estão no GitHub.", "The repositories are on GitHub.")}{" "}
              {t("Estas são as apps que uso todos os dias.", "These are the apps I use every day.")}
            </p>
          </FadeUp>
        </div>

        <div className="mt-[clamp(80px,10vw,160px)] grid gap-[var(--margin)] md:auto-rows-[clamp(240px,26vw,400px)] md:grid-cols-3">
          <Wipe className="md:col-span-2">
            <figure className="flex h-full flex-col">
              <LoopVideo src={asset("snowglade/demo.mp4")} poster={asset("snowglade/demo-poster.jpg")} label={t("Snowglade: neve a acumular no topo das janelas", "Snowglade: snow piling up on top of windows")} className="h-[56vw] min-h-0 flex-1 md:h-auto" />
              <figcaption className="mt-3 text-[length:var(--step-small)] text-[var(--muted)]">{t("Snowglade a correr num Mac.", "Snowglade running on a Mac.")}</figcaption>
            </figure>
          </Wipe>
          <Wipe className="">
            <figure className="flex h-full flex-col">
              <img src={asset("pocketbook/binder.jpg")} alt={t("Pocketbook: capa de um binder no browser", "Pocketbook: a binder cover in the browser")} loading="lazy" className="h-[56vw] w-full min-h-0 flex-1 object-cover md:h-auto " />
              <figcaption className="mt-3 text-[length:var(--step-small)] text-[var(--muted)]">{t("Pocketbook, um binder de cartas.", "Pocketbook, a card binder.")}</figcaption>
            </figure>
          </Wipe>
          <Wipe className="">
            <figure className="flex h-full flex-col">
              <img src={asset("erp-stock/stock.jpg")} alt={t("ERP Stock: lista de produtos de um fornecedor", "ERP Stock: a supplier's product list")} loading="lazy" className="h-[56vw] w-full min-h-0 flex-1 object-cover md:h-auto object-left-top" />
              <figcaption className="mt-3 text-[length:var(--step-small)] text-[var(--muted)]">{t("ERP Stock, em produção numa loja.", "ERP Stock, in production at a shop.")}</figcaption>
            </figure>
          </Wipe>
          <Wipe className="md:col-span-2">
            <figure className="flex h-full flex-col">
              <img src={asset("lecturenote/cover.jpg")} alt={t("LectureNote: lista de aulas gravadas", "LectureNote: list of recorded lectures")} loading="lazy" className="h-[56vw] w-full min-h-0 flex-1 object-cover md:h-auto object-left-top" />
              <figcaption className="mt-3 text-[length:var(--step-small)] text-[var(--muted)]">{t("LectureNote, com as aulas de um semestre.", "LectureNote, with a whole semester of lectures.")}</figcaption>
            </figure>
          </Wipe>
        </div>
      </section>

      {others.length > 0 && (
        <section aria-labelledby="mais-h" className="px-[var(--margin)] pb-[clamp(96px,14vw,200px)]">
          <SplitReveal as="h2" id="mais-h" onScroll text={t("Mais no GitHub", "More on GitHub")} className="text-[length:var(--step-lead)]" />
          <FadeUp className="mt-8 grid gap-x-[var(--margin)] sm:grid-cols-2">
            {others.map((r) => (
              <a key={r.name} href={r.html_url} className="group flex items-baseline justify-between gap-6 bg-[var(--surface)] px-5 py-4 mb-2 transition-colors hover:bg-[var(--ink)] hover:text-[var(--bg)]">
                <span className="font-semibold">{r.name}</span>
                <span className="truncate text-[length:var(--step-small)] opacity-70">{r.description ?? r.language ?? ""}</span>
              </a>
            ))}
          </FadeUp>
        </section>
      )}

      <footer className="overflow-hidden px-[var(--margin)] pb-[var(--margin)]">
        <div className="flex flex-wrap items-end justify-between gap-6 pb-6 text-[length:var(--step-small)]">
          <p className="max-w-[30ch]">{t("Tens uma ideia para uma app, ou um problema que uma app resolvia?", "Have an idea for an app, or a problem an app could solve?")}</p>
          <div className="flex gap-6">
            <a className="link" href="https://github.com/Luziferri">
              GitHub
            </a>
          </div>
        </div>
        <SplitReveal as="p" onScroll text="Luziferri" className="display text-[14.6vw] leading-[0.8]" />
      </footer>
    </div>
  );
}
