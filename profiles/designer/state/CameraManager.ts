import { CameraControls } from '@react-three/drei';
import { makeAutoObservable } from 'mobx';
import * as THREE from 'three';

import { Utils3D } from '../utils/Utils3D';
import { StateManager } from '../host';

export class CameraManager {
  private _libState: StateManager;
  private _perspectiveCameraRef: CameraControls | null = null;
  private _orthographicCameraRef: CameraControls | null = null;

  constructor(libState: StateManager) {
    this._libState = libState;
    makeAutoObservable(this);
  }

  setPerspectiveCameraRef(camera: CameraControls | null) {
    this._perspectiveCameraRef = camera;
  }

  setOrthographicCameraRef(camera: CameraControls | null) {
    this._orthographicCameraRef = camera;
  }

  get perspectiveCameraRef() {
    return this._perspectiveCameraRef;
  }

  get orthographicCameraRef() {
    return this._orthographicCameraRef;
  }

  // Deprecated fallback getter
  get cameraRef() {
    return this._perspectiveCameraRef;
  }

  public resetCameraToRef = () => {
    const meshRef = this._libState.design3DManager.meshManager.groupRef;
    if (meshRef) {
      this.focusCameraTo([meshRef]);
    }
  };

  public focusCameraTo = (obj: THREE.Object3D[]) => {
    const item = Array.isArray(obj) ? obj[obj.length - 1] : obj;
    if (!item) return;

    const { boundingBox, center } = Utils3D.getSizeAndCenter(item);
    this._perspectiveCameraRef?.setLookAt(
      center.x + 3,
      center.y + 3,
      center.z + 3,
      center.x,
      center.y,
      center.z,
      true,
    );
    this._perspectiveCameraRef?.fitToBox(boundingBox, true);
  };
}
