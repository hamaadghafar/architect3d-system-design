import { useEffect, type RefObject } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

export type Projector = (clientX: number, clientY: number) => [number, number] | null;

const PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

/** Exposes a screen → ground-plane (y = 0) projection so HTML drag-and-drop can place components in 3D. */
export function GroundProjector({ apiRef }: { apiRef: RefObject<Projector | null> }) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hit = new THREE.Vector3();
    apiRef.current = (clientX, clientY) => {
      const r = gl.domElement.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return ray.ray.intersectPlane(PLANE, hit) ? [hit.x, hit.z] : null;
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, camera, gl]);
  return null;
}
