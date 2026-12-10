"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

/** A coffee bean: a flattened ellipsoid with the characteristic centre crease. */
function createBeanGeometry() {
  const geo = new THREE.SphereGeometry(1, 24, 16);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    if (v.y < 0) v.y *= 0.55; // flat side
    else v.y -= 0.35 * Math.exp(-(v.x * v.x) / 0.02) * v.y; // crease
    pos.setXYZ(i, v.x * 0.72, v.y * 0.6, v.z);
  }
  geo.computeVertexNormals();
  geo.scale(0.011, 0.011, 0.011);
  return geo;
}

type Props = {
  count?: number;
  /** 0 → 1 as the hero scrolls away; beans drift outward and upward. */
  scroll: React.RefObject<number>;
};

export function Beans({ count = 36, scroll }: Props) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(createBeanGeometry, []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const beans = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        return {
          angle,
          radius: 0.25 + Math.random() * 0.4,
          height: 1.08 + Math.random() * 0.38,
          speed: 0.05 + Math.random() * 0.08,
          bob: Math.random() * Math.PI * 2,
          spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(1.2),
          scale: 0.8 + Math.random() * 0.5,
        };
      }),
    [count],
  );

  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = clock.getElapsedTime();
    const s = scroll.current ?? 0;
    beans.forEach((b, i) => {
      const a = b.angle + t * b.speed;
      const r = b.radius * (1 + s * 0.8);
      // Keep beans behind the camera's near zone so none fill the screen
      dummy.position.set(Math.cos(a) * r, b.height + Math.sin(t * 0.8 + b.bob) * 0.025 + s * 0.35, Math.sin(a) * r * 0.55 - 0.2);
      dummy.rotation.set(t * b.spin.x, t * b.spin.y, t * b.spin.z);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, count]} castShadow>
      <meshPhysicalMaterial color="#3a1f10" roughness={0.38} clearcoat={0.6} clearcoatRoughness={0.3} />
    </instancedMesh>
  );
}
