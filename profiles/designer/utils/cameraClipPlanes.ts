import type { CameraControls } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Tighten perspective near/far to the dolly range + model radius so depth buffer
 * precision is usable (low far/near ratio → less z-fighting on coplanar layers).
 */
export function updatePerspectiveClipPlanes(
  controls: CameraControls,
  boundingRadius: number,
): void {
  const camera = controls.camera;
  if (!(camera instanceof THREE.PerspectiveCamera)) {
    return;
  }

  const margin = Math.max(boundingRadius * 1.5, 1);
  const minDist = controls.minDistance;
  const maxDist = controls.maxDistance;

  const near = Math.max(minDist - margin, boundingRadius * 0.02, 0.5);
  let far = maxDist + margin;
  if (far <= near * 1.5) {
    far = near * 8;
  }

  camera.near = near;
  camera.far = far;
  camera.updateProjectionMatrix();
}

/**
 * Tighten orthographic near/far around the focused mesh (2D collar strip).
 */
export function updateOrthographicClipPlanes(
  controls: CameraControls,
  boundingBox: THREE.Box3,
): void {
  const camera = controls.camera;
  if (!(camera instanceof THREE.OrthographicCamera)) {
    return;
  }

  const center = boundingBox.getCenter(new THREE.Vector3());
  const sphere = boundingBox.getBoundingSphere(new THREE.Sphere());
  const camPos = new THREE.Vector3();
  camera.getWorldPosition(camPos);

  const distToCenter = camPos.distanceTo(center);
  const margin = Math.max(sphere.radius * 4, 50);

  const near = Math.max(distToCenter - margin, 1);
  const far = distToCenter + margin;

  camera.near = near;
  camera.far = Math.max(far, near * 2);
  camera.updateProjectionMatrix();
}
