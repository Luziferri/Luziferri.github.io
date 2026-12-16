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
};

const RADIUS = 8;
const STEP = 0.75; // radians between planes
const W = 5.2;
const H = 3.25;

const vertex = /* glsl */ `
  uniform float uRadius;
  uniform float uVel;
  uniform float uHover;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float s = p.x;
    p.x = uRadius * sin(s / uRadius);
    p.z = uRadius * (1.0 - cos(s / uRadius));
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
  varying vec2 vUv;
  void main() {
    if (vUv.y > uReveal) discard;
    vec2 uv = (vUv - 0.5) * uScale * (1.0 - uHover * 0.06) + 0.5;
    float shift = uVel * 0.018;
    vec3 col;
    col.r = texture2D(uTex, uv + vec2(shift, 0.0)).r;
    col.g = texture2D(uTex, uv).g;
    col.b = texture2D(uTex, uv - vec2(shift, 0.0)).b;
    float grey = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(grey) * 0.3, col, uActive);
    gl_FragColor = vec4(col, uAlpha);
    #include <colorspace_fragment>
  }
`;

function Plane({
  index,
  texture,
  state,
  onOpen,
  onHover,
}: {
  index: number;
  texture: THREE.Texture;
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
    };
  }, [texture]);

  useFrame((_, dt) => {
    const s = state.current;
    const m = mesh.current;
    if (!m || !s) return;
    const uniforms = (m.material as THREE.ShaderMaterial).uniforms as typeof initial;
    const a = index * STEP - (m.parent?.userData.rot ?? 0);
    m.position.set(Math.sin(a) * RADIUS, 0, -Math.cos(a) * RADIUS);
    m.rotation.y = -a;
    m.visible = Math.abs(a) < Math.PI * 0.6;
    // narrow screens: shrink the panels so the active one fits the width
    m.scale.setScalar(Math.min(1, size.width / size.height / 0.72));
    const k = Math.min(1, dt * 6);
    const active = Math.max(0, 1 - Math.abs(a) / STEP);
    uniforms.uActive.value += (active - uniforms.uActive.value) * k;
    uniforms.uHover.value += ((s.hover === index ? 1 : 0) - uniforms.uHover.value) * k;
    uniforms.uVel.value = s.reduced ? 0 : (m.parent?.userData.vel ?? 0);
    const delay = Math.abs(index - Math.round(s.progress)) * 0.12;
    uniforms.uReveal.value = Math.min(1, Math.max(0, (s.reveal - delay) / (1 - Math.min(0.6, delay))));
    const alphaTarget = s.leaving >= 0 && s.leaving !== index ? 0 : 1;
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

function Ring({ covers, state, onOpen, onHover }: { covers: string[]; state: React.RefObject<GalleryState>; onOpen: (i: number, rect: DOMRect) => void; onHover: (i: number) => void }) {
  const textures = useTexture(covers);
  const group = useRef<THREE.Group>(null);
  const mouse = useRef({ x: 0, y: 0 });

  textures.forEach((t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
  });

  useFrame(({ pointer, camera }, dt) => {
    const g = group.current;
    const s = state.current;
    if (!g || !s) return;
    const target = s.progress * STEP;
    // rotation lives on the group itself, never in a prop: a re-render must not reset it
    if (g.userData.rot === undefined) g.userData.rot = target;
    const rot = g.userData.rot ?? target;
    const next = rot + (target - rot) * Math.min(1, dt * 7);
    const vel = THREE.MathUtils.clamp((next - rot) / Math.max(dt, 0.001) / 2.2, -1, 1);
    g.userData.vel = (g.userData.vel ?? 0) + (vel - (g.userData.vel ?? 0)) * Math.min(1, dt * 10);
    g.userData.rot = next;
    // gentle camera parallax with the pointer
    mouse.current.x += (pointer.x - mouse.current.x) * Math.min(1, dt * 3);
    mouse.current.y += (pointer.y - mouse.current.y) * Math.min(1, dt * 3);
    if (!s.reduced) {
      camera.position.x = mouse.current.x * 0.25;
      camera.position.y = mouse.current.y * 0.18;
      camera.lookAt(0, 0.1, -RADIUS);
    }
  });

  return (
    <group ref={group} position={[0, 0.3, 0]} rotation={[0.04, 0, 0]}>
      {textures.map((t, i) => (
        <Plane key={i} index={i} texture={t} state={state} onOpen={onOpen} onHover={onHover} />
      ))}
    </group>
  );
}

export default function Gallery({ running, ...props }: { covers: string[]; state: React.RefObject<GalleryState>; onOpen: (i: number, rect: DOMRect) => void; onHover: (i: number) => void; running: boolean }) {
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
