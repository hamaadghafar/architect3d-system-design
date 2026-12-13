import type { ReactNode } from 'react';
import { Grid, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { CameraRig } from './CameraRig';
import { useSystemStore } from '../../store/useSystemStore';
import { SpreadContext } from '../../three/layout';

/**
 * Shared environment: lights, floor grid, starfield, controls and the camera rig.
 * `spread` widens the horizontal spacing of every primitive in the scene.
 */
export function SceneStage({ children, spread = 1 }: { children: ReactNode; spread?: number }) {
  const autoRotate = useSystemStore((s) => s.autoRotate);
  return (
    <>
      <color attach="background" args={['#0A1020']} />
      <fog attach="fog" args={['#0A1020', 75, 190]} />
      <ambientLight intensity={0.85} />
      <hemisphereLight args={['#bfdbfe', '#0a1020', 0.7]} />
      <directionalLight position={[10, 20, 12]} intensity={1.8} />
      <directionalLight position={[-12, 10, -10]} intensity={0.7} color="#fde68a" />
      <directionalLight position={[0, -12, 6]} intensity={0.45} color="#93c5fd" />
      <pointLight position={[-14, 9, -6]} intensity={70} distance={50} color="#3b82f6" />
      <pointLight position={[14, 7, 9]} intensity={55} distance={50} color="#facc15" />

      <Grid
        position={[0, 0, 0]}
        args={[160, 160]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#13233f"
        sectionSize={5}
        sectionThickness={1}
        sectionColor="#1e3a8a"
        fadeDistance={130}
        fadeStrength={1.6}
        side={THREE.DoubleSide}
        infiniteGrid
      />
      <Stars radius={110} depth={50} count={2500} factor={3.5} saturation={0} fade speed={0.4} />

      {/* Full freedom: orbit 360° horizontally and from directly above to underneath. */}
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.8}
        minDistance={3}
        maxDistance={140}
        minPolarAngle={0}
        maxPolarAngle={Math.PI}
        autoRotate={autoRotate}
        autoRotateSpeed={0.9}
      />
      <CameraRig />
      <SpreadContext.Provider value={spread}>{children}</SpreadContext.Provider>
    </>
  );
}
