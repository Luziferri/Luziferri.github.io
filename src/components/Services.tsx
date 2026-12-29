"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { projects } from "@/data/projects";
import { useT } from "@/lib/i18n";
import { deepOf } from "./gallery/dive";
import { SplitReveal } from "./Motion";

const ObjectStage = dynamic(() => import("./gallery/ObjectStage"), { ssr: false });

type Service = { pt: [string, string]; en: [string, string]; stack: string; projects: string[] };

// What I build, each line proven by the project whose object is on the stage (the first of the list).
const SERVICES: Service[] = [
  {
    pt: ["Apps nativas para Mac", "Utilitários em Swift que vivem no sistema: leves na bateria, sem pedir permissões que não precisam."],
    en: ["Native Mac apps", "Swift utilities that live in the system: light on battery, never asking for permissions they don't need."],
    stack: "Swift, AppKit",
    projects: ["snowglade"],
  },
  {
    pt: ["Apps para Mac e Windows", "Uma base de código para os dois sistemas, com instaladores e atualizações."],
    en: ["Mac and Windows apps", "One codebase for both systems, with installers and updates."],
    stack: "Electron, React, SQLite",
    projects: ["lecturenote", "floatpng"],
  },
  {
    pt: ["Mobile e web", "Apps web que funcionam sem internet e chegam ao Android como app instalável."],
    en: ["Mobile and web", "Web apps that work offline and ship to Android as an installable app."],
    stack: "JavaScript, Capacitor",
    projects: ["pocketbook"],
  },
  {
    pt: ["Jogos em tempo real", "Jogos no browser com 3D e vários ecrãs ligados: a TV mostra, os telemóveis comandam."],
    en: ["Real-time games", "Browser games with 3D and several screens in sync: the TV shows, the phones control."],
    stack: "TypeScript, Three.js, Socket.IO",
    projects: ["movieline"],
  },
  {
    pt: ["Extensões de browser", "Extensões para o Chrome, publicadas na Chrome Web Store e usadas todos os dias."],
    en: ["Browser extensions", "Chrome extensions, published on the Chrome Web Store and used every day."],
    stack: "JavaScript, Manifest V3",
    projects: ["poke-idle"],
  },
  {
    pt: ["Sistemas internos", "Ferramentas de gestão para negócios, alojadas no próprio servidor e fechadas à internet."],
    en: ["Internal systems", "Business tools, hosted on the client's own server and closed to the internet."],
    stack: "Python, Flask, Docker",
    projects: ["erp-stock"],
  },
];
const STAGE = SERVICES.map((s) => s.projects[0]);
const find = (slug: string) => projects.find((p) => p.slug === slug)!;
const FIELDS = STAGE.map((slug) => deepOf(find(slug).color));

/** One stage that stays while the work scrolls by: its object and the colour of the room change with each kind of app. */
export default function Services() {
  const t = useT();
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    // the row that holds the middle of the screen (below the stage, on phones) is the one on stage
    const rows = Array.from(list.current!.children);
    const phone = window.matchMedia("(max-width: 1023px)");
    let io: IntersectionObserver | undefined;
    const watch = () => {
      io?.disconnect();
      io = new IntersectionObserver(
        (es) => {
          for (const e of es) if (e.isIntersecting) setActive(rows.indexOf(e.target));
        },
        { rootMargin: phone.matches ? "-66% 0px -33% 0px" : "-50% 0px -49% 0px" },
      );
      for (const li of rows) io.observe(li);
    };
    watch();
    phone.addEventListener("change", watch);
    return () => {
      phone.removeEventListener("change", watch);
      io?.disconnect();
    };
  }, []);

  return (
    <section id="servicos" aria-labelledby="servicos-h" className="relative">
      {/* the room */}
      <div aria-hidden className="absolute inset-0">
        <div className="sticky top-0 h-svh">
          {FIELDS.map((c, i) => (
            <div key={c} className="absolute inset-0 transition-opacity duration-700" style={{ background: c, opacity: i === active ? 1 : 0 }} />
          ))}
        </div>
      </div>
      <div className="relative lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="sticky top-0 z-10 h-[46svh] lg:order-2 lg:h-svh">
          {/* on phones the text passes under the stage, so the stage brings its own ground */}
          <div aria-hidden className="absolute inset-0 lg:hidden">
            {FIELDS.map((c, i) => (
              <div key={c} className="absolute inset-0 transition-opacity duration-700" style={{ background: c, opacity: i === active ? 1 : 0 }} />
            ))}
          </div>
          <div className="relative h-full">
            <ObjectStage slugs={STAGE} active={active} />
          </div>
        </div>
        <div className="px-[var(--margin)] lg:order-1">
          <div className="pt-16 lg:pt-[clamp(120px,14vw,200px)]">
            <SplitReveal as="h2" id="servicos-h" onScroll text={t("O que faço", "What I do")} className="display text-[clamp(2.6rem,6.4vw,7rem)]" />
            <p className="mt-6 max-w-[34ch] text-[length:var(--step-lead)] leading-[1.25]">{t("Seis tipos de trabalho, cada um com uma app publicada que o prova.", "Six kinds of work, each backed by a published app.")}</p>
          </div>
          <ul ref={list}>
            {SERVICES.map((s, i) => {
              const [title, text] = t(s.pt, s.en);
              return (
                <li key={s.stack} className={`flex min-h-[54svh] flex-col justify-center py-8 transition-opacity duration-500 lg:min-h-[92svh] ${i === active ? "" : "opacity-40"}`}>
                  <h3 className="max-w-[12ch] text-[length:var(--step-head)] font-semibold leading-[0.95] tracking-[-0.03em]">{title}</h3>
                  <p className="mt-6 max-w-[38ch] text-[length:clamp(1.1rem,1rem+0.5vw,1.4rem)] leading-[1.45]">{text}</p>
                  <p className="mt-4 text-[length:var(--step-small)]">{s.stack}</p>
                  <p className="mt-7 flex flex-wrap gap-3">
                    {s.projects.map((slug) => (
                      <Link key={slug} href={`/projetos/${slug}/`} className="btn">
                        {find(slug).name}
                      </Link>
                    ))}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
