import assert from 'node:assert/strict';
import test from 'node:test';
import { OrthographicCamera, PerspectiveCamera } from 'three';
import {
  settleSize,
  stretchCanvas,
} from '../packages/viewer-react/dist/profiles/viewer/components/Viewer/Canvas/ResizeSync.js';

const canvas = (width, height) => ({
  width: 1000,
  height: 800,
  style: {},
  parentElement: { getBoundingClientRect: () => ({ width, height, top: 3, left: 4 }) },
});

test('a moving resize stretches the canvas without touching its buffer', () => {
  const domElement = canvas(1000, 400);
  const camera = new PerspectiveCamera(50, 1000 / 800, 1, 100);
  stretchCanvas({ gl: { domElement }, camera }, 1000, 400);
  assert.deepEqual([domElement.width, domElement.height], [1000, 800]);
  assert.deepEqual(domElement.style, { width: '1000px', height: '400px' });
  // Same projection as a buffer that really is 1000 x 400: no distortion.
  const real = new PerspectiveCamera(50, 1000 / 400, 1, 100);
  assert.deepEqual(camera.projectionMatrix.elements, real.projectionMatrix.elements);

  const flat = new OrthographicCamera(-1, 1, 1, -1);
  stretchCanvas({ gl: { domElement }, camera: flat }, 1000, 400);
  assert.deepEqual([flat.left, flat.right, flat.top, flat.bottom], [-500, 500, 200, -200]);
});

test('settling reallocates once, and only when the size differs', () => {
  const calls = [];
  const state = {
    gl: { domElement: canvas(1000, 400) },
    size: { width: 1000, height: 800 },
    setSize: (...args) => calls.push(args),
  };
  settleSize(state);
  assert.deepEqual(calls, [[1000, 400, 3, 4]]);
  settleSize({ ...state, size: { width: 1000, height: 400 } });
  assert.equal(calls.length, 1);
});
