"use client";

import Link from "next/link";
import { useEffect } from "react";
import { setLang, useLang, useT, type Lang } from "@/lib/i18n";

export default function Header() {
  const lang = useLang();
  const t = useT();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between p-[var(--margin)] text-[length:var(--step-small)] text-[var(--ink)]">
      <Link href="/" className="display text-[length:var(--step-body)]">
        Ricardo
      </Link>
      <nav aria-label={t("Principal", "Main")} className="flex items-center gap-6 md:gap-10">
        <Link className="link" href="/#projetos">
          {t("Projetos", "Work")}
        </Link>
        <Link className="link" href="/#sobre">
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
