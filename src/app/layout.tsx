import type { Metadata } from "next";
import Link from "next/link";
import { Archivo } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import Cursor from "@/components/Cursor";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: "Ricardo — apps para o Mac, o telemóvel e o browser",
  description: "Portfólio de Ricardo (Luziferri): Snowglade, Pocketbook, LectureNote, ERP Stock, Poké Idle e FloatPNG.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt" className={archivo.variable}>
      <body>
        <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between p-[var(--margin)] text-[length:var(--step-small)] text-[var(--ink)] bg-[var(--bg)]">
          <Link href="/" className="display text-[length:var(--step-body)]">
            Ricardo
          </Link>
          <nav aria-label="Principal" className="flex gap-6 md:gap-10">
            <Link className="link" href="/#projetos">
              Projetos
            </Link>
            <Link className="link" href="/#sobre">
              Sobre
            </Link>
            <a className="link" href="https://github.com/Luziferri">
              GitHub
            </a>
          </nav>
        </header>
        <SmoothScroll>{children}</SmoothScroll>
        <Cursor />
      </body>
    </html>
  );
}
