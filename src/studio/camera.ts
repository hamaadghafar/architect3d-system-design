import type { Vec3 } from '../types';
import { useSystemStore } from '../store/useSystemStore';

/** Default studio viewing direction: in front of the lanes, looking down at ~40°. */
export const STUDIO_VIEW: Vec3 = [0, 0.95, 1];

let n = 0;

/** Ask the shared CameraRig to frame every registered component from a direction. */
export function fitCamera(dir: Vec3 = STUDIO_VIEW) {
  useSystemStore.setState({ focus: { target: [0, 0, 0], position: dir, fit: true, nonce: 1e6 + ++n } });
}
