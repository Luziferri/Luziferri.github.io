"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { hasWebgl } from "@/lib/webgl";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { FACES, cardFace, carton, crystal, noteParts, rnd, roundedRect, slab, voxelCells } from "./Worlds";

// The close of the page: one object from each app falls onto the name and stays there. The pointer pushes them.
// Each one is a circle to the physics; `sides` is how many ways it can come to rest.

type Kind = "box" | "card" | "crystal" | "note" | "lecture" | "binder" | "ball";
const PIECES: { kind: Kind; r: number; sides: number }[] = [
  { kind: "ball", r: 1.2, sides: 1 },
  { kind: "box", r: 0.95, sides: 4 },
  { kind: "note", r: 0.95, sides: 4 },
  { kind: "lecture", r: 0.85, sides: 1 },
  { kind: "crystal", r: 0.85, sides: 6 },
  { kind: "binder", r: 0.9, sides: 1 },
  { kind: "card", r: 0.95, sides: 2 },
  { kind: "box", r: 0.7, sides: 4 },
  { kind: "crystal", r: 0.6, sides: 6 },
  { kind: "note", r: 0.65, sides: 4 },
  { kind: "lecture", r: 0.6, sides: 1 },
  { kind: "card", r: 0.75, sides: 2 },
];
type Body = { x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; sides: number; wait: number };

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const media = (p: string) => `${BASE}/media/${p}`;
const G = 26;
const VIEW = 11; // height of the view, in units
const DIST = VIEW / 2 / Math.tan((9 * Math.PI) / 180);
const scratch = new THREE.Object3D();

function Ball({ icon }: { icon: THREE.Texture }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const cells = useMemo(() => voxelCells(icon.image as HTMLImageElement), [icon]);
  useEffect(() => {
    const m = mesh.current!;
    cells.forEach((c, i) => {
      scratch.position.set(c.x, c.y, 0);
      scratch.rotation.set(0, 0, 0);
      scratch.scale.set(1, 1, c.z * 2);
      scratch.updateMatrix();
      m.setMatrixAt(i, scratch.matrix);
      m.setColorAt(i, c.color);
    });
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor!.needsUpdate = true;
  }, [cells]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, cells.length]} frustumCulled={false} scale={1 / 27}>
      <boxGeometry />
      <meshStandardMaterial roughness={0.45} />
    </instancedMesh>
  );
}

function Bodies({ go, reduced }: { go: boolean; reduced: boolean }) {
  const { size, gl } = useThree();
  const [lecture, binder, ball] = useTexture([media("lecturenote/icon.png"), media("pocketbook/icon.png"), media("poke-idle/icon.png")], (l) => {
    for (const t of l as unknown as THREE.Texture[]) t.colorSpace = THREE.SRGBColorSpace;
  });
  const group = useRef<THREE.Group>(null);
  const parts = useMemo(() => {
    const plain = new THREE.MeshStandardMaterial({ map: carton(false, 0), roughness: 0.75 });
    const label = new THREE.MeshStandardMaterial({ map: carton(true, 4), roughness: 0.75 });
    return {
      box: new RoundedBoxGeometry(1.9, 1.9, 1.9, 2, 0.04),
      boxMaterials: [plain, plain, plain, plain, label, plain],
      star: crystal(),
      card: slab(roundedRect(1.36, 1.9, 0.1), 1.36, 1.9, 0.06, 0),
      faces: [cardFace(FACES[0], 0), cardFace(FACES[2], 2)],
      tile: slab(roundedRect(1.9, 1.9, 0.42), 1.9, 1.9, 0.36, 0.03),
      ...noteParts(),
    };
  }, []);

  const bodies = useRef<Body[]>([]);
  const hand = useRef({ x: 99, y: 99, vx: 0, vy: 0, on: false });
  const half = (VIEW * size.width) / size.height / 2;
  const small = half < 7; // phones: fewer and smaller, so they still fit side by side

  useEffect(() => {
    bodies.current = PIECES.map((p, i) => {
      const r = p.r * (small ? 0.78 : 1.6);
      const x = ((i * 0.618 + 0.2) % 1) * 2 - 1;
      return { x: x * (half - r) * 0.92, y: VIEW / 2 + 1.5 + i * 0.9, vx: (rnd(i) - 0.5) * 3, vy: 0, a: rnd(i + 4) * 6, va: (rnd(i + 2) - 0.5) * 5, r, sides: p.sides, wait: i * 0.09 };
    });
    // without motion they are already where they fall
    if (reduced) for (let k = 0; k < 2400; k++) step(bodies.current, 1 / 120, half, null);
  }, [half, small, reduced]);

  useEffect(() => {
    if (reduced) return;
    const h = hand.current;
    let last = 0;
    const move = (e: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * 2 * half;
      const y = (0.5 - (e.clientY - r.top) / r.height) * VIEW;
      const dt = Math.max(0.008, (e.timeStamp - last) / 1000);
      last = e.timeStamp;
      const was = h.on;
      h.on = Math.abs(x) < half + 1 && Math.abs(y) < VIEW / 2 + 1;
      const lim = (v: number) => THREE.MathUtils.clamp(v, -30, 30);
      h.vx = was ? lim((x - h.x) / dt) : 0;
      h.vy = was ? lim((y - h.y) / dt) : 0;
      h.x = x;
      h.y = y;
    };
    // a press throws whatever is near it upwards
    const press = (e: PointerEvent) => {
      move(e);
      if (!h.on) return;
      for (const b of bodies.current) {
        const d = Math.hypot(b.x - h.x, b.y - h.y);
        if (d < 4) {
          b.vy += (1 - d / 4) * 17 + 3;
          b.vx += (b.x - h.x) * 2.4;
          b.va += (rnd(b.r + b.x) - 0.5) * 12;
        }
      }
    };
    window.addEventListener("pointermove", move);
    gl.domElement.addEventListener("pointerdown", press);
    return () => {
      window.removeEventListener("pointermove", move);
      gl.domElement.removeEventListener("pointerdown", press);
    };
  }, [gl, half, reduced]);

  const spare = useRef(0);
  useFrame((_, dt) => {
    if (go && !reduced) {
      spare.current = Math.min(0.05, spare.current + dt);
      while (spare.current > 1 / 120) {
        step(bodies.current, 1 / 120, half, hand.current);
        spare.current -= 1 / 120;
      }
      hand.current.vx *= 0.85;
      hand.current.vy *= 0.85;
    }
    group.current!.children.forEach((o, i) => {
      const b = bodies.current[i];
      if (!b) return;
      o.position.set(b.x, b.y, 0);
      o.rotation.set(0.1, (rnd(i + 7) - 0.5) * 0.7 - b.x * 0.015, b.a, "YXZ");
      o.scale.setScalar(b.r);
    });
  });

  return (
    <group ref={group}>
      {PIECES.map((p, i) => (
        <group key={i}>
          {p.kind === "ball" && <Ball icon={ball} />}
          {p.kind === "box" && <mesh geometry={parts.box} material={parts.boxMaterials} />}
          {p.kind === "crystal" && (
            <mesh geometry={parts.star}>
              <meshStandardMaterial color="#dfeaff" roughness={0.12} metalness={0.15} />
            </mesh>
          )}
          {p.kind === "card" && (
            <mesh geometry={parts.card}>
              <meshStandardMaterial map={parts.faces[i % 2]} roughness={0.3} />
            </mesh>
          )}
          {(p.kind === "lecture" || p.kind === "binder") && (
            <mesh geometry={parts.tile}>
              <meshStandardMaterial map={p.kind === "lecture" ? lecture : binder} roughness={0.3} />
            </mesh>
          )}
          {p.kind === "note" && (
            <group scale={1.9}>
              <mesh geometry={parts.body}>
                <meshStandardMaterial color="#ff8152" roughness={0.42} />
              </mesh>
              <mesh geometry={parts.flap} position={[0.12, -0.5, 0.075]}>
                <meshStandardMaterial color="#ffc4a8" roughness={0.42} />
              </mesh>
              {[-0.155, 0.155].map((x) => (
                <mesh key={x} position={[x, 0.155, 0.06]} scale={[1, 1, 0.35]}>
                  <sphereGeometry args={[0.095, 20, 14]} />
                  <meshStandardMaterial color="#1a1a18" roughness={0.1} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

function step(all: Body[], dt: number, half: number, hand: { x: number; y: number; vx: number; vy: number; on: boolean } | null) {
  const floor = -VIEW / 2;
  for (const b of all) {
    if ((b.wait -= dt) > 0) continue;
    b.vy -= G * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.a += b.va * dt;
    let resting = false;
    if (b.y < floor + b.r) {
      b.y = floor + b.r;
      b.vy = b.vy < -1.5 ? -b.vy * 0.32 : 0;
      b.vx *= 1 - 2.2 * dt;
      b.va += (-b.vx / b.r - b.va) * Math.min(1, dt * 9);
      resting = Math.abs(b.vx) < 1.6;
    }
    if (Math.abs(b.x) > half - b.r) {
      b.x = Math.sign(b.x) * (half - b.r);
      b.vx *= -0.4;
    }
    if (hand?.on) {
      const dx = b.x - hand.x;
      const dy = b.y - hand.y;
      const d = Math.hypot(dx, dy) || 0.001;
      const reach = b.r + 0.75;
      if (d < reach) {
        const push = (reach - d) * 60 * dt;
        b.vx += (dx / d) * push * 6 + hand.vx * dt * 9;
        b.vy += (dy / d) * push * 6 + hand.vy * dt * 9;
      }
    }
    // slow ones settle on their nearest side
    if (resting || (b.sides > 1 && Math.hypot(b.vx, b.vy) < 0.9)) {
      const q = (Math.PI * 2) / b.sides;
      const goal = Math.round(b.a / q) * q;
      b.va += (goal - b.a) * 90 * dt - b.va * 9 * dt;
    }
    b.va = THREE.MathUtils.clamp(b.va, -9, 9);
  }
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      if (a.wait > 0 || b.wait > 0) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.001;
      const over = a.r + b.r - d;
      if (over <= 0) continue;
      const nx = dx / d;
      const ny = dy / d;
      const ma = a.r * a.r;
      const mb = b.r * b.r;
      const sum = ma + mb;
      a.x -= nx * over * (mb / sum) * 0.6;
      a.y -= ny * over * (mb / sum) * 0.6;
      b.x += nx * over * (ma / sum) * 0.6;
      b.y += ny * over * (ma / sum) * 0.6;
      const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (v < 0) {
        const k = (-(v < -1.2 ? 1.25 : 1) * v) / sum;
        a.vx -= nx * k * mb;
        a.vy -= ny * k * mb;
        b.vx += nx * k * ma;
        b.vy += ny * k * ma;
      }
    }
}

function Light() {
  const gl = useThree((s) => s.gl);
  const env = useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const t = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return t;
  }, [gl]);
  useEffect(() => () => env.dispose(), [env]);
  return <primitive object={env} attach="environment" />;
}

export default function Pile() {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [go, setGo] = useState(false);
  const [reduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const ahead = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "50% 0px" });
    const inside = new IntersectionObserver(([e]) => e.isIntersecting && setGo(true), { threshold: 0.45 });
    ahead.observe(box.current!);
    inside.observe(box.current!);
    return () => {
      ahead.disconnect();
      inside.disconnect();
    };
  }, []);
  return (
    <div ref={box} aria-hidden className="h-full w-full">
      {hasWebgl() && <Canvas flat camera={{ position: [0, 0, DIST], fov: 18, near: 1, far: 80 }} dpr={[1, 1.5]} frameloop={near ? "always" : "never"} gl={{ antialias: true, alpha: true }} scene={{ environmentIntensity: 0.45 }} style={{ touchAction: "pan-y" }}>
        <Light />
        <directionalLight position={[-4, 7, 6]} intensity={1.3} />
        <Suspense fallback={null}>
          <Bodies go={go} reduced={reduced} />
        </Suspense>
      </Canvas>}
    </div>
  );
}
