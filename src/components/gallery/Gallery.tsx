"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export type GalleryState = {
  progress: number; // 0 .. n-1, from scroll
  hover: number; // -1 none
  leaving: number; // index being opened, -1 none
  reveal: number; // 0..1 intro
  reduced: boolean;
  dive: number; // click transition: -0.1 (wind-up) .. 1 (panel fills the screen)
};

import { H, RADIUS, W, fillDistance } from "./dive";

const STEP = 0.75; // radians between planes

const vertex = /* glsl */ `
  uniform float uRadius;
  uniform float uVel;
  uniform float uHover;
  uniform float uFlat;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float s = p.x;
    p.x = mix(uRadius * sin(s / uRadius), s, uFlat);
    p.z = mix(uRadius * (1.0 - cos(s / uRadius)), 0.0, uFlat);
    p.z += sin(uv.y * 3.14159) * uVel * 0.55 + uHover * 0.18;
    p.y += sin(uv.x * 3.14159) * uVel * 0.12;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec2 uScale;
  uniform float uVel;
  uniform float uActive;
  uniform float uHover;
  uniform float uReveal;
  uniform float uAlpha;
  uniform float uWarp;
  uniform vec3 uTint;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main() {
    // intro: the picture burns in from the bottom through a noisy front, lit in the project's colour
    float n = noise(vUv * vec2(7.0, 4.5)) * 0.6 + noise(vUv * vec2(24.0, 15.0)) * 0.4;
    float k = mix(vUv.y, n, 0.5);
    float thr = uReveal * 1.16 - 0.08;
    if (k > thr) discard;
    float front = (1.0 - smoothstep(0.0, 0.09, thr - k)) * (1.0 - smoothstep(0.82, 1.0, uReveal));
    vec2 uv = (vUv - 0.5) * uScale * (1.0 - uHover * 0.06) * (1.0 + (1.0 - uReveal) * 0.35) + 0.5;
    float shift = uVel * 0.018 + uWarp * 0.014;
    // zoom blur towards the centre while diving
    vec2 dir = uv - 0.5;
    vec3 col = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      vec2 o = uv - dir * uWarp * 0.16 * (float(i) / 7.0);
      col.r += texture2D(uTex, o + vec2(shift, 0.0)).r;
      col.g += texture2D(uTex, o).g;
      col.b += texture2D(uTex, o - vec2(shift, 0.0)).b;
    }
    col /= 8.0;
    float edge = smoothstep(0.2, 0.75, length(vUv - 0.5));
    col += uTint * uWarp * (0.12 + edge * 0.6);
    float grey = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(grey) * 0.3, col, uActive);
    col = mix(col, uTint * 1.5 + 0.3, front * 0.9);
    gl_FragColor = vec4(col, uAlpha * smoothstep(0.0, 0.25, uReveal));
    #include <colorspace_fragment>
  }
`;

function Plane({
  index,
  texture,
  tint,
  state,
  onOpen,
  onHover,
}: {
  index: number;
  texture: THREE.Texture;
  tint: string;
  state: React.RefObject<GalleryState>;
  onOpen: (i: number, rect: DOMRect) => void;
  onHover: (i: number) => void;
}) {
  const mesh = useRef<THREE.Mesh>(null);
  const { camera, size } = useThree();
  const initial = useMemo(() => {
    const img = texture.image as { width: number; height: number };
    const ia = img.width / img.height;
    const pa = W / H;
    const scale = ia > pa ? new THREE.Vector2(pa / ia, 1) : new THREE.Vector2(1, ia / pa);
    return {
      uTex: { value: texture },
      uScale: { value: scale },
      uRadius: { value: RADIUS },
      uVel: { value: 0 },
      uActive: { value: 0 },
      uHover: { value: 0 },
      uReveal: { value: 0 },
      uAlpha: { value: 1 },
      uFlat: { value: 0 },
      uWarp: { value: 0 },
      uTint: { value: new THREE.Color(tint) },
    };
  }, [texture, tint]);

  useFrame((_, dt) => {
    const s = state.current;
    const m = mesh.current;
    if (!m || !s) return;
    const uniforms = (m.material as THREE.ShaderMaterial).uniforms as typeof initial;
    const delay = Math.abs(index - Math.round(s.progress)) * 0.12;
    const r = Math.min(1, Math.max(0, (s.reveal - delay) / (1 - Math.min(0.6, delay))));
    uniforms.uReveal.value = r;
    // intro: each panel arrives from further out and lower, flipped back and rolled, and lands in its slot
    const e = s.reduced ? 1 : 1 - Math.pow(1 - r, 4);
    const away = 1 - e;
    const side = index % 2 === 0 ? 1 : -1;
    const a = index * STEP - (m.parent?.userData.rot ?? 0) + (m.parent?.userData.spin ?? 0);
    const rad = RADIUS * (1 + away * 0.55);
    m.position.set(Math.sin(a) * rad, -away * 2.2, -Math.cos(a) * rad);
    m.rotation.set(away * 1.1, -a + away * 0.5 * side, away * 0.35 * side, "YXZ");
    m.visible = r > 0 && Math.abs(a) < Math.PI * 0.6;
    // narrow screens: shrink the panels so the active one fits the width
    m.scale.setScalar(Math.min(1, size.width / size.height / 0.72) * (0.55 + 0.45 * e));
    const k = Math.min(1, dt * 6);
    const active = Math.max(0, 1 - Math.abs(a) / STEP);
    uniforms.uActive.value += (active - uniforms.uActive.value) * k;
    uniforms.uHover.value += ((s.hover === index ? 1 : 0) - uniforms.uHover.value) * k;
    uniforms.uVel.value = s.reduced ? 0 : THREE.MathUtils.clamp((m.parent?.userData.vel ?? 0) + (m.parent?.userData.spinVel ?? 0), -1, 1);
    const mine = s.leaving === index;
    uniforms.uFlat.value = mine ? THREE.MathUtils.smoothstep(s.dive, 0, 0.55) : 0;
    uniforms.uWarp.value = mine && !s.reduced ? (m.parent?.userData.warp ?? 0) : 0;
    const alphaTarget = s.leaving >= 0 && !mine ? 0 : 1;
    uniforms.uAlpha.value += (alphaTarget - uniforms.uAlpha.value) * Math.min(1, dt * 8);
  });

  const rectOf = () => {
    const m = mesh.current!;
    const pts = [
      [-W / 2, -H / 2],
      [W / 2, -H / 2],
      [W / 2, H / 2],
      [-W / 2, H / 2],
    ].map(([x, y]) => new THREE.Vector3(x, y, 0).applyMatrix4(m.matrixWorld).project(camera));
    const xs = pts.map((p) => ((p.x + 1) / 2) * size.width);
    const ys = pts.map((p) => ((1 - p.y) / 2) * size.height);
    const l = Math.min(...xs);
    const t = Math.min(...ys);
    return new DOMRect(l, t, Math.max(...xs) - l, Math.max(...ys) - t);
  };

  return (
    <mesh
      ref={mesh}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        onHover(index);
      }}
      onPointerOut={() => onHover(-1)}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onOpen(index, rectOf());
      }}
    >
      <planeGeometry args={[W, H, 48, 24]} />
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={initial} transparent />
    </mesh>
  );
}

function Ring({ covers, colors, onReady, state, onOpen, onHover }: { covers: string[]; colors: string[]; onReady: () => void; state: React.RefObject<GalleryState>; onOpen: (i: number, rect: DOMRect) => void; onHover: (i: number) => void }) {
  const textures = useTexture(covers);
  const group = useRef<THREE.Group>(null);
  const mouse = useRef({ x: 0, y: 0 });
  const lastDive = useRef(0);
  const frames = useRef(0);
  const { size } = useThree();

  textures.forEach((t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
  });

  useFrame(({ pointer, camera }, dt) => {
    const g = group.current;
    const s = state.current;
    if (!g || !s) return;
    if (frames.current < 3 && ++frames.current === 3) onReady(); // textures are in and shaders compiled
    // while opening a project the ring turns to it, whatever the scroll does
    const target = (s.leaving >= 0 ? s.leaving : s.progress) * STEP;
    // rotation lives on the group itself, never in a prop: a re-render must not reset it
    if (g.userData.rot === undefined) g.userData.rot = target;
    const rot = g.userData.rot ?? target;
    const next = rot + (target - rot) * Math.min(1, dt * 7);
    const vel = THREE.MathUtils.clamp((next - rot) / Math.max(dt, 0.001) / 2.2, -1, 1);
    g.userData.vel = (g.userData.vel ?? 0) + (vel - (g.userData.vel ?? 0)) * Math.min(1, dt * 10);
    g.userData.rot = next;
    // intro: the ring unwinds into place; its speed bends the panels and splits the colours like a fast scroll
    const spin = s.reduced ? 0 : -Math.pow(1 - Math.min(1, s.reveal), 3) * 1.9;
    const spinVel = (spin - (g.userData.spin ?? spin)) / Math.max(dt, 0.001) / 2.2;
    g.userData.spin = spin;
    g.userData.spinVel = THREE.MathUtils.clamp(spinVel * 0.5, -1, 1);
    // gentle camera parallax with the pointer
    mouse.current.x += (pointer.x - mouse.current.x) * Math.min(1, dt * 3);
    mouse.current.y += (pointer.y - mouse.current.y) * Math.min(1, dt * 3);
    // dive speed -> warp (blur, glow, streaks)
    if (frames.current <= 1) lastDive.current = s.dive; // no warp spike when the gallery opens mid-dive
    const speed = Math.abs(s.dive - lastDive.current) / Math.max(dt, 0.001);
    lastDive.current = s.dive;
    const wt = Math.min(1, speed * 0.45);
    const w0 = g.userData.warp ?? 0;
    g.userData.warp = w0 + (wt - w0) * Math.min(1, dt * (wt > w0 ? 14 : 5));
    if (!s.reduced) {
      // distance at which the flattened panel covers the whole viewport
      const fill = fillDistance(size.width / size.height);
      const d = s.dive;
      const dp = Math.max(0, d);
      const cy = 0.3 + RADIUS * Math.sin(0.04); // centre of the front panel
      camera.position.x = mouse.current.x * 0.25 * (1 - dp);
      camera.position.y = mouse.current.y * 0.18 * (1 - dp) + cy * dp;
      camera.position.z = 0.01 - d * (RADIUS - fill);
      camera.lookAt(0, 0.1 + (cy - 0.1) * dp, -RADIUS);
      camera.rotation.z = Math.sin(dp * Math.PI) * 0.05;
    }
  });

  return (
    <group ref={group} position={[0, 0.3, 0]} rotation={[0.04, 0, 0]}>
      {textures.map((t, i) => (
        <Plane key={i} index={i} texture={t} tint={colors[i]} state={state} onOpen={onOpen} onHover={onHover} />
      ))}
      <Streaks state={state} />
    </group>
  );
}

const rnd = (k: number) => {
  const x = Math.sin(k * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// light streaks the camera flies through while diving
function Streaks({ state }: { state: React.RefObject<GalleryState> }) {
  const lines = useRef<THREE.LineSegments>(null);
  const N = 320;
  const base = useMemo(() => {
    const b = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = rnd(i) * Math.PI * 2;
      const r = 0.9 + rnd(i + 0.5) * 4.5;
      b[i * 3] = Math.cos(a) * r;
      b[i * 3 + 1] = 0.25 + Math.sin(a) * r * 0.7;
      b[i * 3 + 2] = 1 - rnd(i + 0.25) * 9;
    }
    return b;
  }, []);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    return g;
  }, []);
  useFrame(() => {
    const l = lines.current;
    const s = state.current;
    if (!l || !s) return;
    const w = s.leaving >= 0 && !s.reduced ? (l.parent?.userData.warp ?? 0) : 0;
    l.visible = w > 0.01;
    if (!l.visible) return;
    const attr = l.geometry.attributes.position as THREE.BufferAttribute;
    const pos = attr.array as Float32Array;
    const len = 0.2 + w * 2.6;
    for (let i = 0; i < N; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      pos.set([x, y, z, x, y, z + len], i * 6);
    }
    attr.needsUpdate = true;
    (l.material as THREE.LineBasicMaterial).opacity = w * 0.55;
  });
  return (
    <lineSegments ref={lines} geometry={geo} frustumCulled={false} visible={false}>
      <lineBasicMaterial color="#ffffff" transparent depthWrite={false} opacity={0} />
    </lineSegments>
  );
}

export default function Gallery({ running, ...props }: { covers: string[]; colors: string[]; onReady: () => void; state: React.RefObject<GalleryState>; onOpen: (i: number, rect: DOMRect) => void; onHover: (i: number) => void; running: boolean }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 0.01], fov: 52, near: 0.01, far: 40 }}
      dpr={[1, 2]}
      frameloop={running ? "always" : "never"}
      gl={{ antialias: true, alpha: true }}
      onPointerMissed={() => props.onHover(-1)}
    >
      <Ring {...props} />
    </Canvas>
  );
}
