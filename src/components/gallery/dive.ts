import { gsap } from "gsap";

// Geometry shared by the WebGL gallery and the HTML stand-in used around a route change,
// so the picture on screen and the panel in the ring always have the same shape and place.
export const RADIUS = 8;
export const W = 5.2;
export const H = 3.25;
const HALF = Math.tan((26 * Math.PI) / 180); // fov 52
const CY = 0.3 + RADIUS * Math.sin(0.04); // height of the front panel's centre (group offset + tilt)

const panelScale = (aspect: number) => Math.min(1, aspect / 0.72);

/** camera distance at which the flattened front panel covers the viewport */
export const fillDistance = (aspect: number) => {
  const sc = panelScale(aspect);
  return 0.97 * Math.min((H * sc) / (2 * HALF), (W * sc) / (2 * HALF * aspect));
};

const distAt = (dive: number, aspect: number) => RADIUS - dive * (RADIUS - fillDistance(aspect));

// yellow and orange turn to mud when darkened: these two take their air from the picture instead
const AIR: Record<string, string> = { "#f2d64b": "#2c0a11", "#ff8a5c": "#0f2536", "#8fd3f2": "#1a1458" };

/** the air of a project's scene: its own colour, taken down to a dark tone that white text reads on */
export const deepOf = (hex: string) => {
  if (AIR[hex]) return AIR[hex];
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const h = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const l = (max + min) / 2;
  const s = Math.min(0.62, d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)));
  const L = 0.1;
  const f = (k: number) => {
    const q = (k + h * 2) % 12;
    return Math.round(255 * (L - s * L * Math.max(-1, Math.min(q - 3, 9 - q, 1)))).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};

export type Box = { x: number; y: number; w: number; h: number };

/** where the front panel is on screen at a given dive (1 = covering the screen, 0 = resting in the ring) */
export const panelBox = (dive: number, vw: number, vh: number): Box => {
  const aspect = vw / vh;
  const sc = panelScale(aspect);
  const px = vh / (2 * HALF * distAt(dive, aspect)); // pixels per world unit at the panel
  const w = W * sc * px;
  const h = H * sc * px;
  const up = (CY - 0.1) * (1 - Math.max(0, dive)) * px;
  return { x: (vw - w) / 2, y: (vh - h) / 2 - up, w, h };
};

/** the dive at which the panel is as wide as a given box (to start a morph from a picture on the page) */
export const diveForWidth = (width: number, vw: number, vh: number) => {
  const aspect = vw / vh;
  const dist = (W * panelScale(aspect) * vh) / (2 * HALF * width);
  return gsap.utils.clamp(0, 1, (RADIUS - dist) / (RADIUS - fillDistance(aspect)));
};

/**
 * The way back to the gallery is one tween, started on the project page and picked up by the gallery:
 * t 0→1; the picture morphs from `from` into the panel during the first part, while the camera pulls back
 * from dive d0 to 0.
 */
export type BackDive = { slug: string; cover: string; t: number; d0: number; from: Box | null };
type Win = { __backDive?: BackDive };

export const MORPH = 0.42; // share of t spent morphing the page picture into the panel

export const diveAt = (b: BackDive) => b.d0 * (1 - b.t);

export const backBox = (b: BackDive, vw: number, vh: number): Box => {
  const p = panelBox(diveAt(b), vw, vh);
  if (!b.from) return p;
  const m = gsap.parseEase("power2.inOut")(Math.min(1, b.t / MORPH));
  const f = b.from;
  return { x: f.x + (p.x - f.x) * m, y: f.y + (p.y - f.y) * m, w: f.w + (p.w - f.w) * m, h: f.h + (p.h - f.h) * m };
};

export const startBackDive = (slug: string, cover: string, from: Box | null): BackDive => {
  const vw = innerWidth;
  const vh = innerHeight;
  const back: BackDive = { slug, cover, t: 0, from, d0: from ? Math.max(0.35, diveForWidth(from.w, vw, vh)) : 1 };
  (window as unknown as Win).__backDive = back;
  gsap.to(back, { t: 1, duration: from ? 1.9 : 1.7, ease: from ? "power2.inOut" : "power3.out" });
  return back;
};

export const takeBackDive = (): BackDive | undefined => {
  const w = window as unknown as Win;
  const b = w.__backDive;
  w.__backDive = undefined;
  return b;
};

/** the stand-in: a dark field with the cover cropped exactly like the panel's texture */
export const standIn = (cover: string, ground = "#000") => {
  let el = document.getElementById("back-clone");
  if (el) {
    // left over from a transition that was cut short: stop it and dress it for this one
    gsap.killTweensOf(el);
    const field = el.querySelector<HTMLElement>("[data-field]")!;
    gsap.killTweensOf(field);
    Object.assign(field.style, { background: ground, opacity: "1" });
    el.style.opacity = "1";
    const img = el.querySelector("img")!;
    if (img.getAttribute("src") !== cover) img.src = cover;
    return el;
  }
  el = document.createElement("div");
  el.id = "back-clone";
  Object.assign(el.style, { position: "fixed", inset: "0", zIndex: "40", pointerEvents: "none" });
  const field = document.createElement("div");
  field.dataset.field = "";
  Object.assign(field.style, { position: "absolute", inset: "0", background: ground });
  const box = document.createElement("div");
  box.dataset.box = "";
  Object.assign(box.style, { position: "absolute", left: "0", top: "0", overflow: "hidden", willChange: "transform" });
  const img = document.createElement("img");
  img.src = cover;
  img.alt = "";
  Object.assign(img.style, { width: "100%", height: "100%", objectFit: "cover", display: "block" });
  box.appendChild(img);
  el.append(field, box);
  document.body.appendChild(el);
  return el;
};

export const placeBox = (el: HTMLElement, b: Box) => {
  const box = el.querySelector<HTMLElement>("[data-box]")!;
  Object.assign(box.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` });
};

/** the project page takes over the stand-in left by the previous page: it moves from where it is onto `target`, then goes */
export const landStandIn = (target: HTMLElement, img: HTMLElement | null): (() => void) | null => {
  const el = document.getElementById("back-clone");
  if (!el) return null;
  const box = el.querySelector<HTMLElement>("[data-box]")!;
  const field = el.querySelector<HTMLElement>("[data-field]")!;
  const from: Box = { x: box.offsetLeft, y: box.offsetTop, w: box.offsetWidth, h: box.offsetHeight };
  const k = { t: 0 };
  if (img) gsap.set(img, { opacity: 0 });
  const follow = () => {
    const r = target.getBoundingClientRect();
    const m = k.t;
    placeBox(el, { x: from.x + (r.left - from.x) * m, y: from.y + (r.top - from.y) * m, w: from.w + (r.width - from.w) * m, h: from.h + (r.height - from.h) * m });
  };
  gsap.ticker.add(follow);
  gsap.to(field, { opacity: 0, duration: 0.6, ease: "power1.out" });
  const land = gsap.to(k, {
    t: 1,
    duration: 1.3,
    ease: "expo.inOut",
    delay: 0.1,
    onComplete: () => {
      gsap.ticker.remove(follow);
      if (img) gsap.set(img, { opacity: 1 });
      gsap.to(el, { opacity: 0, duration: 0.25, ease: "power1.out", onComplete: () => el.remove() });
    },
  });
  return () => {
    land.kill();
    gsap.ticker.remove(follow);
  };
};
