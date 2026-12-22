"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { Rig } from "./Worlds";

/**
 * Compiles every shader and uploads every geometry before an object is first shown, one project per frame, so the
 * scroll never has to wait for the GPU. `held` puts it off while a transition is on screen.
 */
export default function Warm({ worlds, rig, still, held }: { worlds: React.RefObject<THREE.Group | null>; rig: React.RefObject<Rig>; still: () => boolean; held?: () => boolean }) {
  const phase = useRef<"idle" | "compiling" | "drawing" | "done">("idle");
  const next = useRef(0);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  useFrame(({ gl, scene, camera }, dt) => {
    if (phase.current === "done") {
      if (rig.current.warm < 1) rig.current.warm = still() ? 1 : Math.min(1, rig.current.warm + dt * 1.6);
      return;
    }
    if (held?.()) return;
    if (phase.current === "idle") {
      phase.current = "compiling";
      // two variants of each material: drawn on the screen and drawn into the floor's reflection
      const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
      const screen = gl.compileAsync(scene, camera);
      gl.setRenderTarget(target);
      const mirror = gl.compileAsync(scene, camera);
      gl.setRenderTarget(null);
      void Promise.allSettled([screen, mirror]).then(() => {
        target.dispose();
        if (live.current) phase.current = "drawing";
      });
      return;
    }
    if (phase.current !== "drawing") return;
    const world = worlds.current?.children[next.current++];
    if (!world) {
      phase.current = "done";
      return;
    }
    // drawn once with everything on; the regular render of this same frame covers it
    const was: [THREE.Object3D, boolean, boolean][] = [];
    world.traverse((o) => {
      was.push([o, o.visible, o.frustumCulled]);
      o.visible = true;
      o.frustumCulled = false;
    });
    gl.render(scene, camera);
    for (const [o, visible, culled] of was) {
      o.visible = visible;
      o.frustumCulled = culled;
    }
  });
  return null;
}
