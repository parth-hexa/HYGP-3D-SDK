import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import * as THREE from 'three';
import CameraControls from 'camera-controls';
import { OrbitControls } from '../packages/viewer-react/dist/profiles/viewer/OrbitControls.js';
import { ModelRotationManager } from '../packages/viewer-react/dist/profiles/viewer/state/design3d/managers/ModelRotationManager.js';

globalThis.DOMRect = new JSDOM().window.DOMRect;
CameraControls.install({ THREE });
const { ROTATE, TOUCH_ROTATE, DOLLY, TOUCH_DOLLY_TRUCK, NONE } = CameraControls.ACTION;

function response(Controls, action, zoom = false) {
  const camera = new THREE.PerspectiveCamera();
  camera.position.z = 5;
  const controls = new Controls(camera);
  controls.rotateTo(1, Math.PI / 2, true);
  if (zoom) controls.dollyTo(3, true);
  // Synthetic drag state, using the real camera-controls integrator.
  controls._state = action;
  controls._isUserControllingRotate = action === ROTATE || action === TOUCH_ROTATE;
  controls._isUserControllingDolly = zoom;
  for (let i = 0; i < 3; i++) controls.update(1 / 60);
  assert.equal(controls.draggingSmoothTime, .125);
  return [controls.azimuthAngle, controls.distance];
}

test('mouse and touch orbit track faster without snapping after 50 ms', () => {
  for (const action of [ROTATE, TOUCH_ROTATE]) {
    const [angle] = response(OrbitControls, action);
    assert.ok(angle > .5 && angle < .8, String(angle));
  }
});

test('programmatic moves, wheel, pinch and overlapping zoom keep native smoothing', () => {
  for (const action of [NONE, DOLLY, TOUCH_DOLLY_TRUCK, ROTATE]) {
    const zoom = action !== NONE;
    assert.deepEqual(response(OrbitControls, action, zoom), response(CameraControls, action, zoom));
  }
});

test('harness drag follows smoothly at different frame rates and reset retains its damping', () => {
  for (const hz of [60, 120]) {
    const manager = new ModelRotationManager({
      designManager: { productManager: { activeFeature: null } },
      design3DManager: { cameraManager: { isTakingScreenshot: false } },
    });
    const pivot = new THREE.Group();
    const camera = new THREE.PerspectiveCamera();
    manager.attachModel(pivot, new THREE.Group());
    manager.targetYaw = 1;
    manager.isDragging = true;
    for (let i = 0; i < hz / 20; i++) manager.update(1 / hz, camera, null);
    const yaw = manager.yaw;
    assert.ok(Math.abs(yaw - (1 - Math.exp(-12 / 20))) < 1e-8, String(yaw));
    manager.isDragging = false;
    manager.beginFullReset();
    manager.update(1 / hz, camera, null);
    assert.ok(Math.abs(manager.yaw - yaw * Math.exp(-6 / hz)) < 1e-8);
  }
});
