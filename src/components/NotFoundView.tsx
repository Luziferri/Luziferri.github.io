"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n";

export default function NotFoundView() {
  const t = useT();
  return (
    <main className="flex min-h-svh flex-col justify-end px-[var(--margin)] pb-[clamp(48px,8vw,120px)] pt-[clamp(120px,14vw,220px)]">
      <h1 className="display text-[clamp(2.6rem,8vw,9rem)]">{t("Página não encontrada", "Page not found")}</h1>
      <p className="mt-6 max-w-[34ch] text-[length:var(--step-lead)] leading-[1.25]">{t("Este endereço não existe ou mudou. Os projetos estão todos na galeria.", "This address doesn't exist or has moved. Every project is in the gallery.")}</p>
      <p className="mt-8">
        <Link className="btn" href="/">
          {t("Ver a galeria", "See the gallery")}
        </Link>
      </p>
    </main>
  );
}
