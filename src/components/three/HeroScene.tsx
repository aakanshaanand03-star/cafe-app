"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree, type ThreeElements } from "@react-three/fiber";
import { ContactShadows, Environment, Float, Sparkles, useGLTF, useTexture } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { CoffeeCup } from "./CoffeeCup";
import { Beans } from "./Beans";

const TABLE_TOP = 1.004; // metres, from the Poly Haven table model

function Model({ url, ...props }: { url: string } & ThreeElements["group"]) {
  const { scene } = useGLTF(url);
  const clone = useMemo(() => scene.clone(true), [scene]);
  useEffect(() => {
    clone.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
    });
  }, [clone]);
  return (
    <group {...props}>
      <primitive object={clone} />
    </group>
  );
}

/** Industrial pendant lamp with a glowing bulb that lights the table. */
function HangingLamp(props: ThreeElements["group"]) {
  return (
    <group {...props}>
      <Model url="/models/hanging_industrial_lamp.glb" />
      <mesh position={[0, -1.29, 0]}>
        <sphereGeometry args={[0.035, 24, 24]} />
        <meshStandardMaterial color="#ffd29a" emissive="#ffb15c" emissiveIntensity={6} toneMapped={false} />
      </mesh>
      <pointLight position={[0, -1.33, 0]} color="#ffb867" intensity={1.6} distance={3} decay={2} />
    </group>
  );
}

/** Blurred cafe interior far behind the table, plus drifting golden dust, for depth. */
function Backdrop() {
  const tex = useTexture("/images/hero-backdrop.jpg");
  tex.colorSpace = THREE.SRGBColorSpace;
  return (
    <group>
      <mesh position={[0, 1.55, -3.2]}>
        <planeGeometry args={[8.5, 4.8]} />
        <meshBasicMaterial map={tex} color="#c9a888" toneMapped={false} fog={false} />
      </mesh>
      <Sparkles count={60} scale={[1.6, 0.6, 1.2]} position={[0, 1.35, -0.2]} size={2.5} speed={0.25} opacity={0.7} color="#ffd9a0" />
    </group>
  );
}

/** Moves the camera gently with the mouse and lifts it as the visitor scrolls. */
function CameraRig({ scroll }: { scroll: React.RefObject<number> }) {
  const { camera, pointer, size } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  const wide = size.width / size.height > 1.15;

  useFrame((_, delta) => {
    const s = scroll.current ?? 0;
    const k = 1 - Math.pow(0.001, delta); // frame-rate independent smoothing
    const baseX = wide ? -0.17 : 0;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, baseX + pointer.x * 0.08, k);
    // On phones the camera sits further back and aims low, so the table fills the top half above the text.
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, (wide ? 1.3 : 1.62) + pointer.y * 0.04 + s * 0.45, k);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, (wide ? 0.88 : 1.5) - s * 0.25, k);
    target.set(baseX, (wide ? 1.07 : 0.82) + s * 0.05, 0.02);
    camera.lookAt(target);
  });
  return null;
}

function TableSetting({ scroll }: { scroll: React.RefObject<number> }) {
  const cups = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (cups.current) cups.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.15) * 0.08 + (scroll.current ?? 0) * 0.6;
  });

  return (
    <group>
      <Model url="/models/round_wooden_table_01.glb" />

      <group ref={cups}>
        <CoffeeCup position={[-0.11, TABLE_TOP, 0.11]} rotation={[0, 0.5, 0]} art="rosetta" />
        <CoffeeCup position={[0.14, TABLE_TOP, -0.02]} rotation={[0, -2.2, 0]} art="heart" color="#c9a682" />
        <Model url="/models/croissant.glb" position={[0.06, TABLE_TOP, 0.26]} rotation={[0, 0.6, 0]} />
        <Model url="/models/strawberry_chocolate_cake.glb" position={[0.02, TABLE_TOP, -0.34]} rotation={[0, 1.2, 0]} />
      </group>

      {/* A hovering cup that gently floats above the table */}
      <Float speed={1.6} rotationIntensity={0.5} floatIntensity={0.6} floatingRange={[0, 0.03]}>
        <CoffeeCup position={[0.24, TABLE_TOP + 0.2, -0.24]} rotation={[0.35, -0.6, 0.15]} art="heart" steam={false} color="#f2e8da" />
      </Float>

      <Beans scroll={scroll} />

      <ContactShadows position={[0, TABLE_TOP + 0.001, 0]} scale={1.4} far={0.35} blur={2.4} opacity={0.65} resolution={512} color="#1a0d05" />
    </group>
  );
}

export default function HeroScene({ scroll }: { scroll: React.RefObject<number> }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 1.3, 0.9], fov: 34, near: 0.05, far: 50 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <Suspense fallback={null}>
        <color attach="background" args={["#1b110b"]} />
        <Environment files="/hdri/comfy_cafe_1k.hdr" environmentIntensity={0.85} />
        <Backdrop />
        <directionalLight position={[-1.5, 2.6, 2.2]} intensity={2.2} color="#ffd9a8" />
        <pointLight position={[0.9, 1.4, 0.6]} intensity={0.8} color="#ff9d4d" distance={3} />
        <HangingLamp position={[-0.32, 2.95, -0.5]} />
        <HangingLamp position={[0.55, 3.05, -0.95]} />
        <TableSetting scroll={scroll} />
        <CameraRig scroll={scroll} />
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={0.7} luminanceThreshold={0.95} luminanceSmoothing={0.2} />
          <Vignette offset={0.25} darkness={0.7} />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload("/models/round_wooden_table_01.glb");
useGLTF.preload("/models/croissant.glb");
useGLTF.preload("/models/strawberry_chocolate_cake.glb");
useGLTF.preload("/models/hanging_industrial_lamp.glb");
useTexture.preload("/images/hero-backdrop.jpg");
