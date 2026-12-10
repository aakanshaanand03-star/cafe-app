"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Billboard } from "@react-three/drei";
import { useFrame, type ThreeElements } from "@react-three/fiber";

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Wispy steam: scrolling value noise, bent sideways as it rises, faded at the edges.
const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0; float a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.0; a *= 0.5; }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float t = uTime * 0.35 + uSeed;
    uv.x += sin(uv.y * 5.0 + t * 2.0) * 0.12 * uv.y;
    float n = fbm(vec2(uv.x * 3.0, uv.y * 2.2 - t));
    float wisp = smoothstep(0.42, 0.85, n);
    float column = smoothstep(0.5, 0.0, abs(uv.x - 0.5)) ;
    float fade = smoothstep(0.0, 0.18, uv.y) * smoothstep(1.0, 0.45, uv.y);
    float alpha = wisp * column * fade * 0.55;
    gl_FragColor = vec4(vec3(1.0, 0.97, 0.92), alpha);
  }
`;

export function Steam(props: ThreeElements["group"]) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uSeed: { value: Math.random() * 100 } }), []);

  useFrame((_, delta) => {
    if (mat.current) mat.current.uniforms.uTime.value += delta;
  });

  return (
    <group {...props}>
      <Billboard lockX lockZ>
        <mesh position={[0, 0.09, 0]}>
          <planeGeometry args={[0.09, 0.2]} />
          <shaderMaterial
            ref={mat}
            uniforms={uniforms}
            vertexShader={vertexShader}
            fragmentShader={fragmentShader}
            transparent
            depthWrite={false}
          />
        </mesh>
      </Billboard>
    </group>
  );
}
