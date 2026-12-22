"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { FLOOR } from "./Worlds";

const shader = {
  name: "WetFloor",
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uFog: { value: new THREE.Color() },
    uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2(0, -6) },
    uStir: { value: 0 },
    uVel: { value: 0 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv4;
    varying vec3 vWorld;
    void main() {
      vUv4 = textureMatrix * vec4(position, 1.0);
      vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec3 uFog;
    uniform float uTime, uStir, uVel;
    uniform vec2 uPointer;
    varying vec4 vUv4;
    varying vec3 vWorld;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    void main() {
      vec2 w = vWorld.xz;
      float dist = length(vWorld - cameraPosition);
      // slow swell + rings where the pointer touches the water + stirring while the ring turns
      vec2 swell = vec2(noise(w * 1.3 + uTime * 0.16), noise(w * 1.3 + 40.0 - uTime * 0.13)) - 0.5;
      vec2 fine = vec2(noise(w * 7.0 - uTime * 0.3), noise(w * 7.0 + 9.0 + uTime * 0.25)) - 0.5;
      vec2 away = w - uPointer;
      float d = length(away);
      vec2 ring = (away / max(d, 0.05)) * sin(d * 9.0 - uTime * 6.5) * exp(-d * 1.15) * uStir;
      vec2 bend = swell * (0.022 + abs(uVel) * 0.06) + fine * 0.003 + ring * 0.035;
      vec2 uv = vUv4.xy / vUv4.w + bend;
      vec3 sum = vec3(0.0);
      float blur = 0.0045;
      for (int i = -4; i <= 4; i++) {
        float f = float(i);
        sum += texture2D(tDiffuse, uv + vec2(f * 0.35, f) * blur).rgb * (5.0 - abs(f));
      }
      sum /= 25.0;
      // bright pictures (a white window) must not wash out the text that sits over the floor
      sum = sum / (1.0 + dot(sum, vec3(0.3, 0.6, 0.1)) * 4.0);
      vec3 ground = uFog * 0.62;
      // grazing angles mirror more, as wet stone does
      float mirror = mix(0.16, 0.85, smoothstep(3.0, 7.5, dist));
      vec3 col = mix(ground, sum, mirror) + ring.x * uFog * 0.5;
      col = mix(col, uFog, smoothstep(8.5, 19.0, dist));
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }
  `,
};

/** a wet dark floor that mirrors the ring; the pointer leaves ripples on it */
export default function Floor({ fog, vel, still }: { fog: React.RefObject<THREE.Color>; vel: React.RefObject<number>; still: React.RefObject<boolean> }) {
  const { size, gl } = useThree();
  const small = size.width < 700;
  const floor = useMemo(() => {
    const k = small ? 0.7 : 0.7;
    const r = new Reflector(new THREE.CircleGeometry(38, 48), {
      shader,
      textureWidth: Math.round(Math.min(1000, size.width * k)),
      textureHeight: Math.round(Math.min(640, size.height * k)),
      multisample: 0,
    });
    r.rotation.x = -Math.PI / 2;
    r.position.y = FLOOR;
    return r;
    // rebuilt only when the screen class changes; a resize keeps the same mirror
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [small, gl]);
  useEffect(() => () => floor.dispose(), [floor]);

  const last = useRef({ x: 0, y: 0 });
  const ray = useMemo(() => ({ caster: new THREE.Raycaster(), plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR), hit: new THREE.Vector3() }), []);
  const mesh = useRef<THREE.Mesh>(null);
  useFrame(({ clock, pointer, camera }, dt) => {
    const u = (mesh.current!.material as THREE.ShaderMaterial).uniforms;
    u.uFog.value.copy(fog.current);
    u.uVel.value = still.current ? 0 : vel.current;
    if (still.current) return;
    u.uTime.value = clock.elapsedTime;
    const moved = Math.hypot(pointer.x - last.current.x, pointer.y - last.current.y);
    last.current = { x: pointer.x, y: pointer.y };
    u.uStir.value += (Math.min(1, moved * 30) - u.uStir.value) * Math.min(1, dt * (moved > 0.002 ? 9 : 0.9));
    ray.caster.setFromCamera(pointer, camera);
    if (ray.caster.ray.intersectPlane(ray.plane, ray.hit) && ray.hit.length() < 14) u.uPointer.value.set(ray.hit.x, ray.hit.z);
  });
  return <primitive ref={mesh} object={floor} />;
}
