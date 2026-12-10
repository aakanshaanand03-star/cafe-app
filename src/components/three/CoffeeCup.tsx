"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";
import { Steam } from "./Steam";

/** Draws latte art (a rosetta or a heart) onto a canvas used as the coffee surface texture. */
function useLatteTexture(kind: "heart" | "rosetta") {
  return useMemo(() => {
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const c = size / 2;

    // Crema: dark rim fading to golden brown
    const crema = ctx.createRadialGradient(c, c, 10, c, c, c);
    crema.addColorStop(0, "#a8683a");
    crema.addColorStop(0.7, "#8a4f27");
    crema.addColorStop(0.93, "#5a2f15");
    crema.addColorStop(1, "#3a1d0c");
    ctx.fillStyle = crema;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = "#f6ead8";
    ctx.shadowColor = "rgba(120,70,30,0.6)";
    ctx.shadowBlur = 14;

    if (kind === "heart") {
      ctx.beginPath();
      ctx.moveTo(c, c + 120);
      ctx.bezierCurveTo(c - 190, c - 10, c - 110, c - 160, c, c - 70);
      ctx.bezierCurveTo(c + 110, c - 160, c + 190, c - 10, c, c + 120);
      ctx.fill();
    } else {
      // Rosetta: stacked leaf layers with a stem through the middle
      for (let i = 0; i < 7; i++) {
        const y = c - 140 + i * 38;
        const w = 150 - i * 16;
        ctx.beginPath();
        ctx.ellipse(c, y, w, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.fillStyle = "#9a5c30";
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.ellipse(c, y + 12, w * 0.85, 10, 0, 0, Math.PI);
        ctx.fill();
        ctx.restore();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#f6ead8";
      ctx.fillRect(c - 4, c - 160, 8, 300);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, [kind]);
}

// Cup wall profile in metres (outer wall up, rim, inner wall down), spun around the Y axis.
const CUP_PROFILE = [
  [0, 0], [0.027, 0], [0.031, 0.004], [0.043, 0.06], [0.0465, 0.07],
  [0.0445, 0.071], [0.0415, 0.064], [0.03, 0.011], [0, 0.011],
].map(([x, y]) => new THREE.Vector2(x, y));

const SAUCER_PROFILE = [
  [0, 0], [0.055, 0], [0.074, 0.007], [0.079, 0.012], [0.076, 0.013], [0.058, 0.006], [0, 0.006],
].map(([x, y]) => new THREE.Vector2(x, y));

type Props = ThreeElements["group"] & {
  color?: string;
  art?: "heart" | "rosetta";
  steam?: boolean;
};

export function CoffeeCup({ color = "#f6eee3", art = "rosetta", steam = true, ...props }: Props) {
  const latte = useLatteTexture(art);
  const cupGeo = useMemo(() => new THREE.LatheGeometry(CUP_PROFILE, 64), []);
  const saucerGeo = useMemo(() => new THREE.LatheGeometry(SAUCER_PROFILE, 64), []);

  const ceramic = (
    <meshPhysicalMaterial color={color} roughness={0.32} clearcoat={0.8} clearcoatRoughness={0.15} side={THREE.DoubleSide} />
  );

  return (
    <group {...props}>
      <mesh geometry={saucerGeo} castShadow receiveShadow>
        {ceramic}
      </mesh>
      <group position={[0, 0.006, 0]}>
        <mesh geometry={cupGeo} castShadow receiveShadow>
          {ceramic}
        </mesh>
        {/* Handle */}
        <mesh position={[0.046, 0.038, 0]} rotation={[0, 0, -Math.PI * 0.55]} castShadow>
          <torusGeometry args={[0.017, 0.0048, 16, 32, Math.PI * 1.1]} />
          {ceramic}
        </mesh>
        {/* Coffee surface with latte art */}
        <mesh position={[0, 0.059, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
          <circleGeometry args={[0.0405, 64]} />
          <meshPhysicalMaterial map={latte} roughness={0.25} clearcoat={0.4} />
        </mesh>
        {steam && <Steam position={[0, 0.075, 0]} />}
      </group>
    </group>
  );
}
