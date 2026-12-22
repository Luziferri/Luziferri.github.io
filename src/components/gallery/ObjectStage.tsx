"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { hasWebgl } from "@/lib/webgl";
import type { GalleryState } from "./Gallery";
import Warm from "./Warm";
import { STEP, World, type Rig } from "./Worlds";

// The gallery's objects on the other pages: the same ring, with the camera close to the main piece of the project in
// front. Changing `active` turns the ring, so one object leaves as the next arrives.
const AIM = new THREE.Vector3(Math.sin(-0.49) * 5.4, 0.62, -Math.cos(0.49) * 5.4);

function Scene({ slugs, active, shown, reduced }: { slugs: string[]; active: number; shown: boolean; reduced: boolean }) {
  const { gl } = useThree();
  const state = useRef<GalleryState>({ progress: 0, hover: -1, leaving: -1, reveal: 0, reduced, dive: 0 });
  const rig = useRef<Rig>({ rot: active * STEP, spin: 0, mx: 0, my: 0, warm: 0, wide: true });
  const worlds = useRef<THREE.Group>(null);
  const env = useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const t = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return t;
  }, [gl]);
  useEffect(() => () => env.dispose(), [env]);
  // the pointer is read from the whole window: the object notices you before you reach it
  const mouse = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (reduced) return;
    const move = (e: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect();
      mouse.current.x = THREE.MathUtils.clamp((e.clientX - r.left - r.width / 2) / (innerWidth * 0.5), -1, 1);
      mouse.current.y = -THREE.MathUtils.clamp((e.clientY - r.top - r.height / 2) / (innerHeight * 0.5), -1, 1);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [gl, reduced]);
  useFrame(({ camera }, dt) => {
    const k = Math.min(1, dt * 4);
    const g = rig.current;
    g.mx += (mouse.current.x - g.mx) * k;
    g.my += (mouse.current.y - g.my) * k;
    g.rot += (active * STEP - g.rot) * (reduced ? 1 : k);
    const s = state.current;
    s.reveal = reduced ? 1 : Math.min(1, Math.max(0.5, s.reveal + (shown ? dt * 0.35 : 0)));
    camera.position.set(g.mx * 0.5, g.my * 0.3, 0);
    camera.lookAt(AIM);
  });
  return (
    <>
      <primitive object={env} attach="environment" />
      <directionalLight position={[-4, 7, 3]} intensity={1.3} />
      <Suspense fallback={null}>
        <group ref={worlds}>
          {slugs.map((slug, i) => (
            <group key={slug}>
              <World slug={slug} index={i} state={state} rig={rig} />
            </group>
          ))}
        </group>
        <Warm worlds={worlds} rig={rig} still={() => reduced} />
      </Suspense>
    </>
  );
}

export default function ObjectStage({ slugs, active = 0 }: { slugs: string[]; active?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false); // within a screen: load, compile, run
  const [seen, setSeen] = useState(false);
  const [reduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const ahead = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "50% 0px" });
    const inside = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.3 });
    ahead.observe(box.current!);
    inside.observe(box.current!);
    return () => {
      ahead.disconnect();
      inside.disconnect();
    };
  }, []);
  return (
    <div ref={box} aria-hidden className="h-full w-full">
      {hasWebgl() && <Canvas flat camera={{ position: [0, 0, 0], fov: 30, near: 0.1, far: 30 }} dpr={[1, 1.5]} frameloop={near ? "always" : "never"} gl={{ antialias: true, alpha: true }} scene={{ environmentIntensity: 0.45 }}>
        <Scene slugs={slugs} active={active} shown={seen} reduced={reduced} />
      </Canvas>}
    </div>
  );
}
