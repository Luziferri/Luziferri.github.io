import type { Metadata } from "next";
import NotFoundView from "@/components/NotFoundView";

export const metadata: Metadata = { title: "Página não encontrada — Ricardo" };

export default function NotFound() {
  return <NotFoundView />;
}
