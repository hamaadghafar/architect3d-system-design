import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { Vec3 } from '../../types';
import { useSystemStore } from '../../store/useSystemStore';
import { sceneBounds } from '../../three/layout';

export const MAX_VMS = 8;
const SLOT_Y0 = 0.5;
const SLOT_DY = 0.27;
const HEIGHT = 2.85;

interface Props {
  id: string;
  /** Base of the rack (y = floor). */
  position: Vec3;
  vmCount: number;
  label: string;
  specs: string;
  description: string;
  color: string;
  highlighted?: boolean;
  onSelect?: () => void;
}

/** A physical host: rack chassis, hypervisor layer and one glowing blade per running VM. */
export function HypervisorRack({ id, position, vmCount, label, specs, description, color, highlighted = false, onSelect }: Props) {
  const [hovered, setHovered] = useState(false);
  const setHoveredNode = useSystemStore((s) => s.setHoveredNode);
  const group = useRef<THREE.Group>(null);
  const active = hovered || highlighted;

  const mats = useMemo(
    () => ({
      chassis: new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.55, roughness: 0.35, emissive: '#0b1220' }),
      frame: new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.7, roughness: 0.3 }),
      hv: new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, toneMapped: false }),
      vm: new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.2, toneMapped: false }),
      empty: new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.3, roughness: 0.6 }),
      led: new THREE.MeshBasicMaterial({ color: '#4ade80', toneMapped: false }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    mats.hv.color.set(color);
    mats.hv.emissive.set(color);
  }, [mats, color]);

  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => m.dispose());
    },
    [mats],
  );

  useEffect(() => {
    sceneBounds.set(id, [position, [position[0], position[1] + HEIGHT + 0.9, position[2]]]);
    return () => {
      sceneBounds.delete(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, position.join(',')]);

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    mats.vm.emissiveIntensity = (1 + Math.sin(t * 2.2) * 0.25) * (active ? 1.5 : 1);
    mats.chassis.emissive.setScalar(active ? 0.12 : 0.04);
    if (group.current) group.current.scale.setScalar(THREE.MathUtils.damp(group.current.scale.x, active ? 1.05 : 1, 10, delta));
  });

  const vms = Math.max(0, Math.min(MAX_VMS, vmCount));

  return (
    <group
      ref={group}
      position={position}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        setHoveredNode({ id, label, kind: 'server', status: 'healthy', description, specs: specs ? [specs] : [] });
      }}
      onPointerOut={() => {
        setHovered(false);
        setHoveredNode(null, id);
      }}
    >
      {/* chassis */}
      <mesh material={mats.chassis} position={[0, HEIGHT / 2, 0]}>
        <boxGeometry args={[1.6, HEIGHT, 1.15]} />
      </mesh>
      {/* rails */}
      {[-0.78, 0.78].map((x) => (
        <mesh key={x} material={mats.frame} position={[x, HEIGHT / 2, 0.6]}>
          <boxGeometry args={[0.07, HEIGHT, 0.06]} />
        </mesh>
      ))}
      {/* hypervisor layer (ESXi / KVM) */}
      <mesh material={mats.hv} position={[0, 0.22, 0.585]}>
        <boxGeometry args={[1.4, 0.16, 0.02]} />
      </mesh>
      {/* VM blades */}
      {Array.from({ length: MAX_VMS }, (_, k) => {
        const on = k < vms;
        const y = SLOT_Y0 + k * SLOT_DY;
        return (
          <group key={k} position={[0, y, 0.585]}>
            <mesh material={on ? mats.vm : mats.empty}>
              <boxGeometry args={[1.32, 0.2, 0.025]} />
            </mesh>
            {on && (
              <mesh material={mats.led} position={[0.58, 0, 0.02]}>
                <circleGeometry args={[0.03, 10]} />
              </mesh>
            )}
          </group>
        );
      })}
      {/* glowing floor pad */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.15, 40]} />
        <meshBasicMaterial color={color} transparent opacity={active ? 0.3 : 0.14} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
