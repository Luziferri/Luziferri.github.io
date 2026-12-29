"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { H, RADIUS, W } from "./dive";
import type { GalleryState } from "./Gallery";

// Every project brings its own objects into the space around its panel. They sit nearer or further than the panel
// and turn at a different rate, so the scene shifts in depth with the scroll, the pointer and the dive.

export const STEP = 0.75; // radians between panels
export const FLOOR = -1.42;

/** what the ring shares with everything around it, written once per frame */
export type Rig = { rot: number; spin: number; mx: number; my: number; warm: number; wide?: boolean };
type Refs = { state: React.RefObject<GalleryState>; rig: React.RefObject<Rig> };
type WorldProps = Refs & { index: number };

const { clamp, smoothstep } = THREE.MathUtils;
export const rnd = (k: number) => {
  const x = Math.sin(k * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const backOut = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

const tmp = new THREE.Object3D(); // scratch for instance matrices

type View = { a: number; act: number; dp: number; t: number; narrow: boolean; mx: number; my: number };

/** where project `index` is: its angle from the front, and how present it is (0 = away, 1 = in front) */
function view(index: number, { state, rig }: Refs, t: number, aspect: number): View {
  const s = state.current;
  const g = rig.current;
  const a = index * STEP - g.rot + g.spin;
  const near = smoothstep(1 - Math.abs(a) / (STEP * 0.92), 0.05, 0.85);
  const shown = s.reduced ? 1 : clamp((s.reveal - 0.55) / 0.45, 0, 1);
  const dp = Math.max(0, s.dive);
  const other = s.leaving >= 0 && s.leaving !== index;
  return { a, act: other ? 0 : near * shown * smoothstep(g.warm, 0, 1) * (1 - smoothstep(dp, 0.45, 0.85)), dp, t: s.reduced ? 0 : t, narrow: !g.wide && aspect < 0.9, mx: g.mx, my: g.my };
}

type Spot = { th: number; y: number; r: number; size: number; delay: number; phase: number };

/** puts an object on its own orbit; `r` closer than the panel makes it move faster than the panel */
function place(o: THREE.Object3D, v: View, p: Spot, float = 0.1) {
  const k = clamp(v.act * 1.7 - p.delay * 0.7, 0, 1);
  const pop = k <= 0 ? 0 : backOut(k);
  o.visible = pop > 0.01;
  if (!o.visible) return pop;
  const rate = 1 + (RADIUS - p.r) * 0.16;
  // phones: there is no room beside the panel, so objects gather above it and just below
  const th = v.narrow ? p.th * 0.29 : p.th;
  const y = v.narrow && float > 0 ? (p.y > 0.5 ? 1.75 + (p.y - 0.5) * 0.35 : -0.55 + p.y * 0.3) : p.y;
  const ang = v.a * rate + th * (1 + v.dp * 1.4);
  o.position.set(Math.sin(ang) * p.r, y + Math.sin(v.t * 0.7 + p.phase * 6.28) * float, -Math.cos(ang) * p.r);
  o.scale.setScalar(p.size * pop * (v.narrow ? 0.5 : 1));
  return pop;
}

const useAspect = () => useThree((s) => s.size.width / s.size.height);

// --- geometry helpers ---------------------------------------------------------------------------------------------

export const roundedRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
};

/** an extruded shape whose picture covers its w × h face */
export const slab = (shape: THREE.Shape, w: number, h: number, depth: number, bevel: number) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  const p = g.attributes.position;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, clamp(p.getX(i) / w + 0.5, 0, 1), clamp(p.getY(i) / h + 0.5, 0, 1));
  return g;
};

export const drawn = (w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) => {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  paint(el.getContext("2d")!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

// --- Snowglade: it snows, and the snow settles on the top edge of the panel, as the app does with windows -----------

const snowVertex = /* glsl */ `
  attribute vec4 seed;
  uniform float uTime, uA, uPx, uAct;
  varying float vA;
  void main() {
    float r = 2.6 + seed.y * 9.0;
    float ang = (seed.x - 0.5) * 2.4 + uA * (1.0 + (8.0 - r) * 0.12) + sin(uTime * 0.3 + seed.w * 6.28) * 0.04;
    float fall = mod(seed.z * 6.0 - uTime * (0.22 + seed.w * 0.3), 6.0);
    vec4 mv = viewMatrix * vec4(sin(ang) * r, ${FLOOR.toFixed(2)} + fall, -cos(ang) * r, 1.0);
    vA = uAct * smoothstep(0.0, 0.4, fall) * (0.35 + seed.w * 0.65);
    gl_PointSize = uPx * (0.018 + seed.w * 0.035) / max(0.4, -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;
const snowFragment = /* glsl */ `
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = vA * (1.0 - smoothstep(0.28, 0.5, d));
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.93, 0.96, 1.0), a);
  }
`;

export const crystal = () => {
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) {
    const arm: THREE.BufferGeometry[] = [new THREE.BoxGeometry(0.07, 1, 0.07).translate(0, 0.5, 0)];
    for (const [y, l] of [[0.45, 0.34], [0.72, 0.24]])
      for (const side of [-1, 1]) arm.push(new THREE.BoxGeometry(0.055, l, 0.055).translate(0, l / 2, 0).rotateZ(side * 1.05).translate(0, y, 0));
    parts.push(...arm.map((g) => g.rotateZ((k * Math.PI) / 3)));
  }
  return mergeGeometries(parts)!;
};
const CRYSTALS: Spot[] = [
  { th: -0.47, y: 0.75, r: 5.2, size: 0.46, delay: 0.1, phase: 0.1 },
  { th: 0.45, y: 1.7, r: 6.4, size: 0.34, delay: 0.3, phase: 0.5 },
  { th: -0.56, y: -0.1, r: 6.8, size: 0.24, delay: 0.5, phase: 0.8 },
  { th: 0.5, y: 0.1, r: 4.6, size: 0.3, delay: 0.2, phase: 0.3 },
];

function Snow({ index, ...refs }: WorldProps) {
  const aspect = useAspect();
  const points = useRef<THREE.Points>(null);
  const flakes = useRef<THREE.Group>(null);
  const { geo, uniforms, star } = useMemo(() => {
    const N = 900;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute("seed", new THREE.BufferAttribute(Float32Array.from({ length: N * 4 }, (_, i) => rnd(i * 1.37 + 3)), 4));
    return { geo: g, uniforms: { uTime: { value: 0 }, uA: { value: 0 }, uPx: { value: 1 }, uAct: { value: 0 } }, star: crystal() };
  }, []);
  useFrame(({ clock, size, gl }) => {
    const v = view(index, refs, clock.elapsedTime, aspect);
    const p = points.current!;
    p.visible = v.act > 0.01;
    const u = (p.material as THREE.ShaderMaterial).uniforms;
    u.uTime.value = v.t + 20;
    u.uA.value = v.a;
    u.uAct.value = v.act;
    u.uPx.value = (size.height * gl.getPixelRatio()) / 0.9755;
    flakes.current!.children.forEach((o, i) => {
      place(o, v, CRYSTALS[i]);
      if (v.narrow && CRYSTALS[i].y > 0.5) o.visible = false; // on phones the headline is up there
      o.rotation.set(0.4 + v.my * 0.5, v.t * 0.3 + i + v.mx * 0.8, v.t * 0.12 + i);
    });
  });
  return (
    <>
      <points ref={points} geometry={geo} frustumCulled={false}>
        <shaderMaterial vertexShader={snowVertex} fragmentShader={snowFragment} uniforms={uniforms} transparent depthWrite={false} />
      </points>
      <group ref={flakes}>
        {CRYSTALS.map((_, i) => (
          <mesh key={i} geometry={star}>
            <meshStandardMaterial color="#dfeaff" roughness={0.12} metalness={0.15} />
          </mesh>
        ))}
      </group>
    </>
  );
}

/** the snow on top of the panel: follows its curve and thickens while the project stays in front */
export function SnowCap({ index, ...refs }: WorldProps) {
  const mesh = useRef<THREE.Mesh>(null);
  const depth = useRef(0);
  const aspect = useAspect();
  const geo = useMemo(() => {
    const A = 110;
    const B = 10;
    const pos: number[] = [];
    const ids: number[] = [];
    for (let i = 0; i <= A; i++) {
      const s = (i / A - 0.5) * W * 1.01;
      const edge = Math.pow(1 - Math.pow(Math.abs(i / A - 0.5) * 2, 6), 0.5);
      const lump = 0.62 + 0.22 * Math.sin(s * 2.3 + 1) + 0.13 * Math.sin(s * 5.9) + 0.07 * Math.sin(s * 13.1 + 2);
      for (let j = 0; j <= B; j++) {
        const f = (j / B) * Math.PI;
        const z = RADIUS * (1 - Math.cos(s / RADIUS)) + Math.cos(f) * 0.15 * (0.5 + lump * 0.5);
        pos.push(RADIUS * Math.sin(s / RADIUS), Math.sin(f) * 0.3 * lump * edge, z);
        if (i < A && j < B) {
          const q = i * (B + 1) + j;
          ids.push(q, q + B + 1, q + 1, q + 1, q + B + 1, q + B + 2);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ids);
    g.computeVertexNormals();
    return g;
  }, []);
  useFrame(({ clock }, dt) => {
    const v = view(index, refs, clock.elapsedTime, aspect);
    const m = mesh.current!;
    const goal = refs.state.current.reduced ? 1 : v.act > 0.9 ? 1 : v.act * 0.25;
    depth.current += (goal - depth.current) * Math.min(1, dt * (goal > depth.current ? 0.35 : 4));
    m.visible = v.act > 0.02;
    const sc = Math.min(1, aspect / 0.72);
    m.position.set(Math.sin(v.a) * RADIUS, (H / 2 - 0.01) * sc, -Math.cos(v.a) * RADIUS);
    m.rotation.y = -v.a;
    m.scale.set(sc, sc * Math.max(0.001, depth.current), sc);
  });
  return (
    <mesh ref={mesh} geometry={geo} visible={false}>
      <meshStandardMaterial color="#f3f7ff" emissive="#8fa6d8" emissiveIntensity={0.25} roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
  );
}

// --- Pocketbook: loose cards from the binder --------------------------------------------------------------------------

const CARDS: Spot[] = [
  { th: -0.5, y: 0.85, r: 5.0, size: 0.86, delay: 0, phase: 0.1 },
  { th: -0.41, y: -0.2, r: 6.3, size: 0.62, delay: 0.25, phase: 0.4 },
  { th: 0.44, y: 1.75, r: 6.6, size: 0.66, delay: 0.35, phase: 0.7 },
  { th: 0.52, y: 0.2, r: 4.9, size: 0.8, delay: 0.1, phase: 0.9 },
  { th: -0.3, y: 2.1, r: 7.2, size: 0.5, delay: 0.5, phase: 0.2 },
  { th: 0.36, y: -0.72, r: 5.6, size: 0.42, delay: 0.55, phase: 0.6 },
];
export const FACES = ["#ff7a1a", "#ffc814", "#5aa9e6", "#57b894", "#e4572e", "#8d6cab"];

export const cardFace = (color: string, i: number) =>
  drawn(300, 420, (c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, 300, 420);
    c.fillStyle = "#1f2136";
    c.fillRect(22, 22, 256, 376);
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(40, 82, 220, 170, 8);
    c.fill();
    // a plain motif per type: no artwork from the real cards
    c.fillStyle = "#fff6e0";
    c.save();
    c.translate(150, 167);
    c.beginPath();
    if (i % 3 === 0) {
      c.moveTo(0, -62);
      c.bezierCurveTo(58, -10, 50, 58, 0, 58);
      c.bezierCurveTo(-50, 58, -58, -10, 0, -62);
    } else if (i % 3 === 1) {
      c.moveTo(14, -64);
      c.lineTo(-40, 10);
      c.lineTo(-4, 10);
      c.lineTo(-14, 64);
      c.lineTo(40, -12);
      c.lineTo(4, -12);
    } else {
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? 26 : 62;
        c.lineTo(Math.sin((k * Math.PI) / 5) * r, -Math.cos((k * Math.PI) / 5) * r);
      }
    }
    c.fill();
    c.restore();
    c.font = "800 34px Archivo, system-ui, sans-serif";
    c.fillText(`#${String(98 + i * 27).padStart(3, "0")}`, 40, 64);
    c.fillRect(40, 280, 180, 14);
    c.globalAlpha = 0.5;
    c.fillRect(40, 310, 220, 10);
    c.fillRect(40, 332, 200, 10);
    c.fillRect(40, 354, 120, 10);
  });

function Cards({ index, ...refs }: WorldProps) {
  const group = useRef<THREE.Group>(null);
  const aspect = useAspect();
  const { geo, faces } = useMemo(() => ({ geo: slab(roundedRect(1, 1.4, 0.07), 1, 1.4, 0.022, 0), faces: FACES.map(cardFace) }), []);
  useFrame(({ clock }) => {
    const v = view(index, refs, clock.elapsedTime, aspect);
    group.current!.children.forEach((o, i) => {
      const k = place(o, v, CARDS[i], 0.12);
      const side = CARDS[i].th < 0 ? 1 : -1;
      // each card is dealt in with a full turn, then leans towards the pointer
      o.rotation.set(-0.12 + v.my * 0.35 + Math.sin(v.t * 0.5 + i) * 0.1, side * 0.5 + v.mx * 0.7 + (1 - k) * 5 + Math.sin(v.t * 0.4 + i * 2) * 0.22, side * 0.16 + Math.sin(v.t * 0.3 + i) * 0.08);
    });
  });
  return (
    <group ref={group}>
      {CARDS.map((_, i) => (
        <mesh key={i} geometry={geo}>
          <meshPhysicalMaterial map={faces[i]} roughness={0.32} clearcoat={1} clearcoatRoughness={0.12} iridescence={0.55} iridescenceIOR={1.6} iridescenceThicknessMinimum={180} iridescenceThicknessMaximum={520} />
        </mesh>
      ))}
    </group>
  );
}

// --- LectureNote: a studio microphone hears the lecture, and the lecture comes out as written pages ---------------------

const BARS = 96;
const LIME = "#c4f24b";
const MIC: Spot = { th: -0.49, y: 0.62, r: 5.2, size: 0.86, delay: 0, phase: 0 };
const PAGES: Spot[] = [
  { th: 0.5, y: 0.5, r: 5, size: 0.92, delay: 0.15, phase: 0.2 },
  { th: 0.42, y: 1.8, r: 6.8, size: 0.66, delay: 0.35, phase: 0.6 },
  { th: 0.55, y: -0.42, r: 6.4, size: 0.5, delay: 0.55, phase: 0.9 },
];

/** speech: phrases with pauses between them, made of fast syllables */
const speech = (t: number) => (0.35 + 0.65 * smoothstep(Math.sin(t * 0.9) + Math.sin(t * 0.37 + 1) * 0.6, -0.6, 0.5)) * (0.45 + 0.55 * Math.abs(Math.sin(t * 5.3) * Math.cos(t * 3.1)));

// what the pages say: a biology lecture, with the parts that matter highlighted
const LECTURES = [
  { title: "Biologia, aula 12", lines: ["Hoje vemos como a célula", "consegue a sua energia.", "*A mitocôndria produz a", "*maior parte do ATP.", "A glicólise acontece fora", "dela, no citoplasma, e", "não precisa de oxigénio.", "*Isto sai no exame."] },
  { title: "Resumo", lines: ["*Três fases, por ordem:", "glicólise, ciclo de Krebs", "e cadeia respiratória.", "A última é a que rende", "mais energia.", "*Rever a figura 4."] },
  { title: "Perguntas", lines: ["Porque é que o músculo", "tem mais mitocôndrias?", "*Porque gasta mais ATP."] },
];
const page = ({ title, lines }: (typeof LECTURES)[number]) =>
  drawn(512, 680, (c) => {
    c.fillStyle = "#f4f5ef";
    c.fillRect(0, 0, 512, 680);
    c.fillStyle = "#15161a";
    c.font = "800 44px Archivo, system-ui, sans-serif";
    c.fillText(title, 44, 92);
    c.font = "500 33px Archivo, system-ui, sans-serif";
    lines.forEach((l, i) => {
      const y = 168 + i * 58;
      const text = l.replace("*", "");
      if (l !== text) {
        c.fillStyle = LIME;
        c.fillRect(36, y - 34, c.measureText(text).width + 18, 46);
      }
      c.fillStyle = "#15161a";
      c.fillText(text, 44, y);
    });
  });

/** a surface turned on a lathe, with its points evenly spaced so a woven texture keeps its shape */
const turned = (points: [number, number][], steps: number) => {
  const path = new THREE.CurvePath<THREE.Vector2>();
  for (let i = 1; i < points.length; i++) path.add(new THREE.LineCurve(new THREE.Vector2(...points[i - 1]), new THREE.Vector2(...points[i])));
  return new THREE.LatheGeometry(path.getSpacedPoints(steps), 56);
};

const micParts = () => {
  const dome = Array.from({ length: 13 }, (_, i): [number, number] => {
    const a = (i / 12) * (Math.PI / 2);
    return [Math.max(0.0001, Math.cos(a) * 0.4), 0.52 + Math.sin(a) * 0.4];
  });
  const rib = new THREE.CatmullRomCurve3([...dome.slice().map(([x, y]) => new THREE.Vector3(x + 0.005, y + 0.004, 0)), ...dome.slice(0, -1).reverse().map(([x, y]) => new THREE.Vector3(-x - 0.005, y + 0.004, 0))].concat(new THREE.Vector3(-0.405, 0.1, 0)));
  rib.points.unshift(new THREE.Vector3(0.405, 0.1, 0));
  const metal = [
    turned([[0.0001, -1], [0.16, -1], [0.17, -0.93], [0.3, -0.9], [0.37, -0.8], [0.38, -0.72], [0.38, 0], [0.415, 0.01], [0.415, 0.1], [0.38, 0.11]], 90),
    new THREE.TubeGeometry(rib, 64, 0.02, 8),
    // the cradle: two hoops, joined by rods
    new THREE.TorusGeometry(0.64, 0.028, 10, 64).rotateX(Math.PI / 2).translate(0, -0.2, 0),
    new THREE.TorusGeometry(0.64, 0.028, 10, 64).rotateX(Math.PI / 2).translate(0, -0.66, 0),
    ...[0.6, 2.2, 3.75, 5.3].map((a) => new THREE.CylinderGeometry(0.02, 0.02, 0.46, 8).translate(Math.cos(a) * 0.64, -0.43, Math.sin(a) * 0.64)),
  ].map((g) => (g.index ? g.toNonIndexed() : g));
  const cords: THREE.BufferGeometry[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (const y of [-0.2, -0.66])
    for (let i = 0; i < 12; i++) {
      const at = (r: number, k: number) => new THREE.Vector3(Math.cos((k / 12) * Math.PI * 2) * r, y, Math.sin((k / 12) * Math.PI * 2) * r);
      const from = at(i % 2 ? 0.64 : 0.385, i);
      const to = at(i % 2 ? 0.385 : 0.64, i + 1);
      const dir = to.clone().sub(from);
      const len = dir.length();
      cords.push(new THREE.CylinderGeometry(0.013, 0.013, len, 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir.normalize())).translate((from.x + to.x) / 2, y, (from.z + to.z) / 2));
    }
  cords.push(new THREE.CylinderGeometry(0.386, 0.386, 0.035, 56, 1, true).translate(0, -0.055, 0));
  // everything below the microphone, down to the floor
  const drop = (MIC.y - FLOOR) / MIC.size;
  const stand = [
    new THREE.CylinderGeometry(0.035, 0.035, drop - 1, 16).translate(0, -(drop + 1) / 2, 0),
    new THREE.CylinderGeometry(0.075, 0.075, 0.22, 20).translate(0, -1.1, 0),
    new THREE.CylinderGeometry(0.5, 0.54, 0.07, 48).translate(0, -drop + 0.035, 0),
  ];
  const weave = drawn(32, 32, (c) => {
    c.fillStyle = "#0b0c0d";
    c.fillRect(0, 0, 32, 32);
    c.lineWidth = 7;
    for (const [color, x0, x1] of [["#8e918e", 0, 32], ["#e4e6e0", 32, 0]] as const) {
      c.strokeStyle = color;
      for (const o of [-32, 0, 32]) {
        c.beginPath();
        c.moveTo(x0 + o, 0);
        c.lineTo(x1 + o, 32);
        c.stroke();
      }
    }
  });
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(40, 13);
  // the light behind the mesh, seen only through its holes
  const holes = drawn(32, 32, (c) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, 32, 32);
    c.strokeStyle = "#000000";
    c.lineWidth = 9;
    for (const [x0, x1] of [[0, 32], [32, 0]])
      for (const o of [-32, 0, 32]) {
        c.beginPath();
        c.moveTo(x0 + o, 0);
        c.lineTo(x1 + o, 32);
        c.stroke();
      }
  });
  holes.wrapS = holes.wrapT = THREE.RepeatWrapping;
  holes.repeat.copy(weave.repeat);
  return { metal: mergeGeometries(metal)!, grille: turned([[0.38, 0.1], [0.4, 0.52], ...dome.slice(1)], 40), cords: mergeGeometries(cords)!, stand: mergeGeometries(stand)!, weave, holes };
};

function Lecture({ index, icon, ...refs }: WorldProps & { icon: string }) {
  const badge = useTexture(icon, (l) => {
    (l as THREE.Texture).colorSpace = THREE.SRGBColorSpace;
  });
  const bars = useRef<THREE.InstancedMesh>(null);
  const mic = useRef<THREE.Group>(null);
  const grille = useRef<THREE.MeshStandardMaterial>(null);
  const stand = useRef<THREE.Mesh>(null);
  const pages = useRef<THREE.Group>(null);
  const aspect = useAspect();
  const { bar, parts, sheet, faces, tile } = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1.33, 14, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.pow(p.getX(i) + 0.5, 2) * 0.16); // a loose page, lifting at one side
    g.computeVertexNormals();
    return { bar: new RoundedBoxGeometry(0.042, 1, 0.042, 2, 0.02), parts: micParts(), sheet: g, faces: LECTURES.map(page), tile: slab(roundedRect(0.3, 0.3, 0.066), 0.3, 0.3, 0.03, 0.004) };
  }, []);
  useFrame(({ clock }) => {
    const v = view(index, refs, clock.elapsedTime, aspect);
    const m = bars.current!;
    m.visible = v.act > 0.01;
    if (m.visible) {
      const span = v.narrow ? 0.56 : 1.62;
      const r = 7.5;
      for (let i = 0; i < BARS; i++) {
        const u = i / (BARS - 1);
        const th = (u - 0.5) * span;
        // the voice leaves the microphone and runs to the right, getting calmer until it is text
        const from = Math.abs(u - 0.2);
        const level = speech(v.t - from * 5 + 20) * (0.55 + 0.45 * Math.sin(i * 1.9)) * (0.25 + 0.75 * Math.exp(-from * 2.6));
        const beside = v.narrow ? 0.3 : smoothstep(Math.abs(th), 0.335, 0.39);
        const h = (0.05 + Math.abs(level) * 2.9) * beside * clamp(v.act * 2.2 - from * 1.4, 0, 1);
        const ang = v.a * 1.08 + th * (1 + v.dp);
        const w = h > 0.02 ? 1 : 0.001;
        tmp.position.set(Math.sin(ang) * r, v.narrow ? -0.95 : 0.72, -Math.cos(ang) * r);
        tmp.rotation.set(0, -ang, 0);
        tmp.scale.set(w, Math.max(0.001, h), w);
        tmp.updateMatrix();
        m.setMatrixAt(i, tmp.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    }
    const k = place(mic.current!, v, MIC, v.narrow ? 0.05 : 0);
    // a slow half turn each way, never far from showing its badge
    mic.current!.rotation.set(0, 0.55 + v.mx * 0.5 + (1 - k) * 4 + Math.sin(v.t * 0.35) * 0.3, 0);
    stand.current!.visible = !v.narrow;
    grille.current!.emissiveIntensity = 0.15 + speech(v.t + 20) * 1.5;
    pages.current!.children.forEach((o, i) => {
      const q = place(o, v, PAGES[i], 0.1);
      o.rotation.set(-0.08 - v.my * 0.3 + (1 - q) * 1.6, -0.42 + v.mx * 0.55 + Math.sin(v.t * 0.4 + i * 2) * 0.12, -0.09 + i * 0.1 + Math.sin(v.t * 0.33 + i) * 0.04);
    });
  });
  return (
    <>
      <instancedMesh ref={bars} args={[bar, undefined, BARS]} frustumCulled={false}>
        <meshBasicMaterial color={LIME} />
      </instancedMesh>
      <group ref={mic}>
        <mesh geometry={parts.metal}>
          <meshStandardMaterial color="#c9cbc6" metalness={0.85} roughness={0.3} envMapIntensity={1.7} />
        </mesh>
        <mesh geometry={parts.grille}>
          <meshStandardMaterial ref={grille} map={parts.weave} metalness={0.55} roughness={0.4} envMapIntensity={1.6} emissive={LIME} emissiveMap={parts.holes} />
        </mesh>
        <mesh geometry={parts.cords}>
          <meshBasicMaterial color={LIME} />
        </mesh>
        <mesh ref={stand} geometry={parts.stand}>
          <meshStandardMaterial color="#4a4c50" metalness={0.8} roughness={0.35} envMapIntensity={1.6} />
        </mesh>
        <mesh geometry={tile} position={[0, -0.43, 0.385]}>
          <meshStandardMaterial map={badge} roughness={0.3} />
        </mesh>
      </group>
      <group ref={pages}>
        {PAGES.map((_, i) => (
          <mesh key={i} geometry={sheet}>
            <meshStandardMaterial map={faces[i]} emissive="#ffffff" emissiveMap={faces[i]} emissiveIntensity={0.32} roughness={0.8} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
    </>
  );
}

// --- ERP Stock: labelled boxes land and pile up on the shop floor ------------------------------------------------------

// on the shelves at the left, clear of the title: x and base inside the rack, size, turn
const RACK: Spot = { th: -0.49, y: FLOOR, r: 6.4, size: 1, delay: 0, phase: 0 };
const SHELVES = [0.62, 1.72];
const STORED = [
  [-0.42, 0.66, 0.72, 0.1],
  [0.36, 0.66, 0.56, -0.2],
  [0.38, 1.22, 0.36, 0.25],
  [-0.4, 1.76, 0.58, -0.12],
  [0.36, 1.76, 0.7, 0.08],
] as const;
// on the floor at the right: angle, radius, size, base, turn
const PILE = [
  [0.45, 7.5, 0.95, 0, -0.25],
  [0.45, 7.5, 0.7, 0.95, 0.2],
  [0.58, 7.1, 0.8, 0, 0.35],
  [0.575, 7.1, 0.55, 0.8, -0.2],
  [0.45, 7.5, 0.45, 1.65, 0.5],
] as const;
const bounce = (t: number) => {
  if (t < 0.55) return Math.pow(t / 0.55, 2);
  const q = (t - 0.55) / 0.45;
  return 1 - Math.sin(q * Math.PI) * 0.09 * (1 - q);
};

export const carton = (label: boolean, seed: number) =>
  drawn(256, 256, (c) => {
    c.fillStyle = "#b98a56";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#1b8a72";
    c.fillRect(108, 0, 40, 256);
    if (!label) return;
    c.fillStyle = "#f6f4ee";
    c.fillRect(28, 118, 140, 106);
    c.fillStyle = "#17231f";
    for (let x = 40, k = seed; x < 154; k++) {
      const w = 2 + Math.floor(rnd(k) * 6);
      c.fillRect(x, 130, w, 52);
      x += w + 2 + Math.floor(rnd(k + 0.5) * 4);
    }
    c.font = "700 22px Archivo, system-ui, sans-serif";
    c.fillText(`SKU ${1040 + seed * 13}`, 40, 210);
  });

function Boxes({ index, ...refs }: WorldProps) {
  const group = useRef<THREE.Group>(null);
  const rack = useRef<THREE.Group>(null);
  const stored = useRef<THREE.Group>(null);
  const aspect = useAspect();
  const { geo, mats } = useMemo(() => {
    const plain = carton(false, 0);
    const mat = (t: THREE.Texture) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 });
    const p = mat(plain);
    return {
      geo: new RoundedBoxGeometry(1, 1, 1, 2, 0.018),
      mats: [...PILE, ...STORED].map((_, i) => [p, p, p, p, mat(carton(true, i + 1)), p]),
    };
  }, []);
  useFrame(({ clock }) => {
    const v = view(index, refs, clock.elapsedTime, aspect);
    group.current!.children.forEach((o, i) => {
      const [th, r, size, base, turn] = PILE[i];
      const k = clamp(v.act * 2 - i * 0.2, 0, 1);
      o.visible = k > 0.001;
      const n = v.narrow ? 0.5 : 1;
      const ang = v.a * (1 + (RADIUS - r) * 0.16) + th * (v.narrow ? 0.36 : 1) * (1 + v.dp * 1.4);
      o.position.set(Math.sin(ang) * r, FLOOR + (base + size / 2) * n + (1 - bounce(k)) * 5, -Math.cos(ang) * r);
      o.rotation.set((1 - k) * 0.7, turn - ang + (1 - k) * 1.5, (1 - k) * 0.5);
      o.scale.setScalar(size * n);
    });
    const g = rack.current!;
    place(g, v, RACK, 0);
    g.rotation.y = -Math.atan2(g.position.x, -g.position.z) + 0.25;
    stored.current!.children.forEach((o, i) => {
      const [x, base, size, turn] = STORED[i];
      const k = clamp(v.act * 2.2 - 0.3 - i * 0.18, 0, 1);
      o.visible = k > 0.001;
      o.position.set(x, base + size / 2 + (1 - bounce(k)) * 4, 0);
      o.rotation.set((1 - k) * 0.6, turn + (1 - k) * 1.2, (1 - k) * -0.5);
      o.scale.setScalar(size);
    });
  });
  return (
    <>
      <group ref={group}>
        {PILE.map((_, i) => (
          <mesh key={i} geometry={geo} material={mats[i]} />
        ))}
      </group>
      <group ref={rack}>
        {SHELVES.map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <boxGeometry args={[1.75, 0.07, 0.85]} />
            <meshStandardMaterial color="#1b8a72" roughness={0.4} metalness={0.3} />
          </mesh>
        ))}
        {[-1, 1].flatMap((x) =>
          [-1, 1].map((z) => (
            <mesh key={`${x}${z}`} position={[x * 0.85, 1.35, z * 0.39]}>
              <boxGeometry args={[0.06, 2.7, 0.06]} />
              <meshStandardMaterial color="#0f5c4d" roughness={0.4} metalness={0.3} />
            </mesh>
          )),
        )}
        <group ref={stored}>
          {STORED.map((_, i) => (
            <mesh key={i} geometry={geo} material={mats[PILE.length + i]} />
          ))}
        </group>
      </group>
    </>
  );
}

// --- Poké Idle: the extension's pixel-art icon rebuilt out of cubes ------------------------------------------------------

/** the icon read pixel by pixel into cubes, each with a depth and a place to fly in from */
export const voxelCells = (image: HTMLImageElement) => {
  const G = 64;
  const el = document.createElement("canvas");
  el.width = el.height = G;
  const c = el.getContext("2d", { willReadFrequently: true })!;
  c.imageSmoothingEnabled = false;
  c.drawImage(image, 0, 0, G, G);
  const d = c.getImageData(0, 0, G, G).data;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < G && y < G && d[(y * G + x) * 4 + 3] > 128;
  const out: { x: number; y: number; z: number; color: THREE.Color; dx: number; dy: number; dz: number; lag: number }[] = [];
  for (let y = 0; y < G; y++)
    for (let x = 0; x < G; x++) {
      if (!solid(x, y)) continue;
      // depth: the ball is round, whatever sticks out of it (horns, wings, tail) stays thin
      const q = 1 - Math.pow((x - 31) / 25, 2) - Math.pow((y - 33) / 21, 2);
      const z = Math.max(1.6, Math.sqrt(Math.max(0, q)) * 19);
      const i = (y * G + x) * 4;
      const s = x * 7.3 + y * 131.7;
      out.push({
        x: x - 31.5,
        y: 31.5 - y,
        z: Math.round(z),
        color: new THREE.Color().setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace),
        dx: (rnd(s) - 0.5) * 150,
        dy: (rnd(s + 1) - 0.3) * 110,
        dz: (rnd(s + 2) - 0.5) * 150,
        lag: rnd(s + 3) * 0.45,
      });
    }
  return out;
};

function Voxels({ index, icon, ...refs }: WorldProps & { icon: string }) {
  const tex = useTexture(icon);
  const model = useRef<THREE.Group>(null);
  const cubes = useRef<THREE.InstancedMesh>(null);
  const loose = useRef<THREE.InstancedMesh>(null);
  const built = useRef(-1);
  const aspect = useAspect();
  const cells = useMemo(() => voxelCells(tex.image as HTMLImageElement), [tex]);
  const LOOSE = 46;
  const setColors = (m: THREE.InstancedMesh | null) => {
    if (!m || m.instanceColor) return;
    for (let i = 0; i < m.count; i++) m.setColorAt(i, m.count === LOOSE ? cells[Math.floor(rnd(i + 9) * cells.length)].color : cells[i].color);
  };
  useEffect(() => {
    setColors(cubes.current);
    setColors(loose.current);
  });
  useFrame(({ clock }) => {
    const v = view(index, refs, clock.elapsedTime, aspect);
    const g = model.current!;
    // the model itself does not pop: its cubes fly in and lock together
    place(g, { ...v, act: v.act > 0.01 ? 1 : 0 }, { th: -0.47, y: 0.62, r: 5.2, size: 0.0235, delay: 0, phase: 0 });
    g.rotation.set(-v.my * 0.4, 0.42 + v.mx * 0.9 + Math.sin(v.t * 0.45) * 0.35, 0);
    const m = cubes.current!;
    const k = Math.round(v.act * 400) / 400;
    if (k !== built.current) {
      built.current = k;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        const e = clamp(k * 1.45 - c.lag, 0, 1);
        const away = Math.pow(1 - e, 3);
        tmp.position.set(c.x + c.dx * away, c.y + c.dy * away, c.dz * away);
        tmp.rotation.set(away * 4, away * 5, 0);
        const s = clamp(e * 3, 0.001, 1);
        tmp.scale.set(s, s, Math.max(0.001, s * (1 + (c.z * 2 - 1) * (1 - away))));
        tmp.updateMatrix();
        m.setMatrixAt(i, tmp.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    }
    const l = loose.current!;
    l.visible = v.act > 0.01;
    if (!l.visible) return;
    for (let i = 0; i < LOOSE; i++) {
      const r = 4 + rnd(i) * 5;
      const th = (rnd(i + 0.3) - 0.5) * (v.narrow ? 0.7 : 1.7);
      const ang = v.a * (1 + (RADIUS - r) * 0.16) + th * (1 + v.dp * 1.4);
      const y = ((rnd(i + 0.7) * 4.6 + v.t * (0.05 + rnd(i + 0.1) * 0.08)) % 4.6) + FLOOR;
      tmp.position.set(Math.sin(ang) * r, y, -Math.cos(ang) * r);
      tmp.rotation.set(v.t * 0.3 + i, v.t * 0.4 + i, 0);
      tmp.scale.setScalar((0.05 + rnd(i + 0.9) * 0.1) * v.act * Math.sin(((y - FLOOR) / 4.6) * Math.PI));
      tmp.updateMatrix();
      l.setMatrixAt(i, tmp.matrix);
    }
    l.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <group ref={model}>
        <instancedMesh ref={cubes} args={[undefined, undefined, cells.length]} frustumCulled={false}>
          <boxGeometry />
          <meshStandardMaterial roughness={0.45} />
        </instancedMesh>
      </group>
      <instancedMesh ref={loose} args={[undefined, undefined, LOOSE]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial roughness={0.45} />
      </instancedMesh>
    </>
  );
}

// --- FloatPNG: the app's sticky note, alive, among other floating cut-outs. Its eyes follow the pointer -----------------

/** the sticky note of the app icon: a sheet with a cut corner, and the corner folded up */
export const noteParts = () => {
  const s = new THREE.Shape();
  const c = 0.5;
  const r = 0.06;
  const f = 0.38;
  s.moveTo(-c + r, -c);
  s.lineTo(c - f, -c);
  s.lineTo(c, -c + f);
  s.lineTo(c, c - r);
  s.quadraticCurveTo(c, c, c - r, c);
  s.lineTo(-c + r, c);
  s.quadraticCurveTo(-c, c, -c, c - r);
  s.lineTo(-c, -c + r);
  s.quadraticCurveTo(-c, -c, -c + r, -c);
  const t = new THREE.Shape();
  t.moveTo(0, 0);
  t.lineTo(f, f);
  t.lineTo(0.06, f);
  t.quadraticCurveTo(0, f, 0, f - 0.06);
  return { body: slab(s, 1, 1, 0.09, 0.012), flap: slab(t, 1, 1, 0.012, 0.006) };
};
const NOTES: Spot[] = [
  { th: -0.48, y: 0.75, r: 5.2, size: 1.12, delay: 0, phase: 0 },
  { th: 0.47, y: 1.85, r: 6.6, size: 0.62, delay: 0.35, phase: 0.4 },
  { th: 0.4, y: -0.75, r: 5.4, size: 0.4, delay: 0.5, phase: 0.7 },
];
const CUTS: Spot[] = [
  { th: 0.56, y: 0.15, r: 5, size: 0.8, delay: 0.2, phase: 0.3 },
  { th: -0.4, y: -0.15, r: 6.6, size: 0.62, delay: 0.4, phase: 0.8 },
];

function Notes({ index, icons, ...refs }: WorldProps & { icons: string[] }) {
  const textures = useTexture(icons, (loaded) => {
    for (const t of Array.isArray(loaded) ? loaded : [loaded]) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
    }
  });
  const notes = useRef<THREE.Group>(null);
  const cuts = useRef<THREE.Group>(null);
  const aspect = useAspect();
  const { body, flap, tile } = useMemo(() => {
    return { ...noteParts(), tile: slab(roundedRect(0.8, 0.8, 0.17), 1, 1, 0.12, 0.012) };
  }, []);
  useFrame(({ clock }) => {
    const v = view(index, refs, clock.elapsedTime, aspect);
    notes.current!.children.forEach((o, i) => {
      const k = place(o, v, NOTES[i], 0.14);
      const side = NOTES[i].th < 0 ? 1 : -1;
      o.rotation.set(-v.my * 0.35, side * 0.3 + v.mx * 0.6 + (1 - k) * 2.5, side * 0.07 + Math.sin(v.t * 0.5 + i) * 0.07);
      const eyes = o.children[2];
      eyes.position.x = v.mx * 0.07;
      eyes.position.y = v.my * 0.06;
      const beat = (v.t * 0.27 + i * 0.37) % 1;
      eyes.scale.y = v.t > 0 && beat > 0.96 ? 0.12 : 1;
    });
    cuts.current!.children.forEach((o, i) => {
      place(o, v, CUTS[i], 0.12);
      const side = CUTS[i].th < 0 ? 1 : -1;
      o.rotation.set(-v.my * 0.3, side * 0.45 + v.mx * 0.6, side * -0.12 + Math.sin(v.t * 0.4 + i) * 0.1);
    });
  });
  return (
    <>
      <group ref={notes}>
        {NOTES.map((_, i) => (
          <group key={i}>
            <mesh geometry={body}>
              <meshStandardMaterial color="#ff8152" roughness={0.42} />
            </mesh>
            <mesh geometry={flap} position={[0.12, -0.5, 0.075]} rotation={[0.12, -0.12, 0]}>
              <meshStandardMaterial color="#ffc4a8" roughness={0.42} />
            </mesh>
            <group>
              {[-0.155, 0.155].map((x) => (
                <mesh key={x} position={[x, 0.155, 0.06]} scale={[1, 1, 0.35]}>
                  <sphereGeometry args={[0.095, 24, 16]} />
                  <meshStandardMaterial color="#1a1a18" roughness={0.1} />
                </mesh>
              ))}
            </group>
          </group>
        ))}
      </group>
      <group ref={cuts}>
        {CUTS.map((_, i) => (
          <mesh key={i} geometry={tile}>
            <meshStandardMaterial map={textures[i]} roughness={0.3} />
          </mesh>
        ))}
      </group>
    </>
  );
}

// --- MovieLine: the dice of the board game rolls by itself, among die-cut stickers for the album ------------------------

const NAVY = "#141f5c";
const DIE: Spot = { th: -0.49, y: 0.62, r: 5.2, size: 0.92, delay: 0, phase: 0 };
const STICKERS: Spot[] = [
  { th: 0.5, y: 0.5, r: 5, size: 1.05, delay: 0.15, phase: 0.2 },
  { th: 0.43, y: 1.8, r: 6.8, size: 0.95, delay: 0.35, phase: 0.6 },
  { th: -0.385, y: 2.2, r: 7.2, size: 0.72, delay: 0.5, phase: 0.4 },
  { th: 0.4, y: -0.7, r: 5.5, size: 0.52, delay: 0.55, phase: 0.9 },
  { th: -0.4, y: -0.55, r: 6.2, size: 0.62, delay: 0.4, phase: 0.7 },
];

/** a drawing with the white edge of a die-cut sticker: its own outline, painted white all around it */
const sticker = (paint: (c: CanvasRenderingContext2D) => void) =>
  drawn(512, 512, (c) => {
    const art = document.createElement("canvas");
    art.width = art.height = 512;
    const a = art.getContext("2d")!;
    a.lineCap = a.lineJoin = "round";
    paint(a);
    const edge = document.createElement("canvas");
    edge.width = edge.height = 512;
    const e = edge.getContext("2d")!;
    e.drawImage(art, 0, 0);
    e.globalCompositeOperation = "source-in";
    e.fillStyle = "#fff";
    e.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 40; k++) c.drawImage(edge, Math.cos((k / 40) * Math.PI * 2) * 17, Math.sin((k / 40) * Math.PI * 2) * 17);
    c.drawImage(art, 0, 0);
  });
const box = (c: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number, r: number) => {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
const disc = (c: CanvasRenderingContext2D, color: string, x: number, y: number, r: number) => box(c, color, x - r, y - r, r * 2, r * 2, r);
const poly = (c: CanvasRenderingContext2D, color: string, points: number[][]) => {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fill();
};
const stroke = (c: CanvasRenderingContext2D, width: number, points: number[][]) => {
  c.strokeStyle = NAVY;
  c.lineWidth = width;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.stroke();
};
const square = (color: string, text: string, size: number) => (c: CanvasRenderingContext2D) => {
  box(c, color, 60, 60, 392, 392, 6);
  c.fillStyle = NAVY;
  c.font = `italic 900 ${size}px Archivo, system-ui, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, 250, 266);
};
const ALBUM: ((c: CanvasRenderingContext2D) => void)[] = [
  // television
  (c) => {
    stroke(c, 20, [[170, 50], [250, 150], [345, 60]]);
    stroke(c, 22, [[140, 410], [120, 455]]);
    stroke(c, 22, [[372, 410], [392, 455]]);
    box(c, "#43c8b8", 50, 150, 412, 270, 34);
    box(c, NAVY, 88, 188, 260, 194, 18);
    poly(c, "#fff", [[184, 234], [184, 336], [268, 285]]);
    disc(c, NAVY, 405, 232, 24);
    disc(c, NAVY, 405, 304, 24);
  },
  // film camera
  (c) => {
    stroke(c, 22, [[215, 330], [130, 460]]);
    stroke(c, 22, [[225, 330], [225, 465]]);
    stroke(c, 22, [[235, 330], [320, 460]]);
    poly(c, "#e0001b", [[340, 270], [450, 205], [450, 355]]);
    box(c, NAVY, 90, 215, 270, 130, 16);
    for (const x of [140, 290]) {
      disc(c, "#6cb0ff", x, 135, 72);
      disc(c, NAVY, x, 135, 24);
    }
  },
  // arcade machine
  (c) => {
    poly(c, "#a3da47", [[130, 50], [382, 50], [382, 150], [352, 170], [352, 260], [410, 310], [380, 460], [132, 460], [102, 310], [160, 260], [160, 170], [130, 150]]);
    box(c, NAVY, 165, 82, 182, 44, 6);
    box(c, NAVY, 178, 168, 156, 96, 6);
    for (const [x, y] of [[238, 190], [254, 190], [222, 206], [238, 206], [254, 206], [270, 206], [222, 222], [270, 222]]) box(c, "#fff", x, y, 17, 17, 0);
    stroke(c, 12, [[180, 345], [180, 305]]);
    disc(c, "#e0001b", 180, 298, 21);
    disc(c, "#fff", 270, 325, 15);
    disc(c, "#fff", 318, 325, 15);
  },
  square("#ff9d47", "?", 330),
  square("#ff8fb0", "1994", 128),
];

// pips of a dice, in the order of the faces of a box: opposite faces add up to seven
const PIPS = [1, 6, 2, 5, 3, 4];
const pips = (n: number) =>
  drawn(256, 256, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 256, 256);
    const [a, m, b] = [66, 128, 190];
    const at = [...(n % 2 ? [[m, m]] : []), ...(n > 1 ? [[a, a], [b, b]] : []), ...(n > 3 ? [[a, b], [b, a]] : []), ...(n === 6 ? [[a, m], [b, m]] : [])];
    for (const [x, y] of at) disc(c, NAVY, x, y, 25);
  });
const AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)];
const turn = new THREE.Quaternion();
const ROLL = 2.6; // seconds between rolls

function Stickers({ index, ...refs }: WorldProps) {
  const die = useRef<THREE.Group>(null);
  const cube = useRef<THREE.Mesh>(null);
  const group = useRef<THREE.Group>(null);
  const roll = useRef({ n: 0, rest: new THREE.Quaternion() });
  const aspect = useAspect();
  const { geo, faces, sheet, art } = useMemo(() => ({ geo: new RoundedBoxGeometry(1, 1, 1, 5, 0.13), faces: PIPS.map(pips), sheet: new THREE.PlaneGeometry(1, 1), art: ALBUM.map(sticker) }), []);
  useFrame(({ clock }) => {
    const v = view(index, refs, clock.elapsedTime, aspect);
    const k = place(die.current!, v, DIE, 0.08);
    die.current!.rotation.set(0.5 - v.my * 0.3, 0.62 + v.mx * 0.6 + (1 - k) * 4, 0.12);
    // it tips over one edge at a time, then rests: the numbers can be read
    const n = Math.floor(v.t / ROLL);
    const r = roll.current;
    if (n !== r.n) {
      r.rest.premultiply(turn.setFromAxisAngle(AXES[r.n % 2], Math.PI / 2));
      r.n = n;
    }
    const f = smoothstep((v.t / ROLL) % 1, 0.62, 1);
    cube.current!.quaternion.copy(r.rest).premultiply(turn.setFromAxisAngle(AXES[n % 2], (f * Math.PI) / 2));
    cube.current!.position.y = Math.sin(f * Math.PI) * 0.22;
    group.current!.children.forEach((o, i) => {
      const pop = place(o, v, STICKERS[i], 0.1);
      const side = STICKERS[i].th < 0 ? 1 : -1;
      o.rotation.set(-v.my * 0.35, side * 0.38 + v.mx * 0.6 + (1 - pop) * 3, side * 0.1 + Math.sin(v.t * 0.5 + i * 2) * 0.07);
    });
  });
  return (
    <>
      <group ref={die}>
        <mesh ref={cube} geometry={geo}>
          {faces.map((map, i) => (
            <meshStandardMaterial key={i} attach={`material-${i}`} map={map} roughness={0.35} />
          ))}
        </mesh>
      </group>
      <group ref={group}>
        {art.map((map, i) => (
          <mesh key={i} geometry={sheet}>
            <meshStandardMaterial map={map} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.55} />
          </mesh>
        ))}
      </group>
    </>
  );
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const media = (p: string) => `${BASE}/media/${p}`;

/** the objects of one project; a project without a scene of its own simply has its colour and the floor */
export function World({ slug, ...p }: WorldProps & { slug: string }) {
  if (slug === "snowglade") return <Snow {...p} />;
  if (slug === "movieline") return <Stickers {...p} />;
  if (slug === "pocketbook") return <Cards {...p} />;
  if (slug === "lecturenote") return <Lecture {...p} icon={media("lecturenote/icon.png")} />;
  if (slug === "erp-stock") return <Boxes {...p} />;
  if (slug === "poke-idle") return <Voxels {...p} icon={media("poke-idle/icon.png")} />;
  if (slug === "floatpng") return <Notes {...p} icons={[media("lecturenote/icon.png"), media("pocketbook/icon.png")]} />;
  return null;
}
