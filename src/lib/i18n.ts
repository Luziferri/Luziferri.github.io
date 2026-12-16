"use client";

import { useCallback, useSyncExternalStore } from "react";

// Site language: Portuguese by default, English on request. Kept in localStorage and switched in place (no reload).
export type Lang = "pt" | "en";

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};
const read = (): Lang => (localStorage.getItem("lang") === "en" ? "en" : "pt");

export const setLang = (lang: Lang) => {
  localStorage.setItem("lang", lang);
  document.documentElement.lang = lang;
  listeners.forEach((f) => f());
};

export const useLang = () => useSyncExternalStore(subscribe, read, () => "pt" as Lang);

/** t("Olá", "Hello") */
export const useT = () => {
  const lang = useLang();
  return useCallback(<T,>(pt: T, en: T) => (lang === "en" ? en : pt), [lang]);
};
