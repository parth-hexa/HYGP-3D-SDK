import { makeAutoObservable } from 'mobx';
import * as THREE from 'three';

import { MeshInfo } from '../core/MeshInfo';
import { StateManager } from '../host';

export class MeshManager {
  private _libState: StateManager;
  private _meshInfos: MeshInfo[] = [];
  private _groupRef: THREE.Group | null = null;
  private _scale = 0; // range e.g. -100 to +100
  private _moveX = 0; // range e.g. -1 to +1
  private _moveY = 0; // range e.g. -1 to +1

  constructor(libState: StateManager) {
    this._libState = libState;
    makeAutoObservable(this);
  }

  get meshInfos() {
    return this._meshInfos;
  }

  setMeshInfos(meshInfos: MeshInfo[]) {
    this._meshInfos = meshInfos;
  }

  setGroupRef(group: THREE.Group) {
    this._groupRef = group;
  }

  get groupRef() {
    return this._groupRef;
  }

  get scale() {
    return this._scale;
  }

  get moveX() {
    return this._moveX;
  }

  get moveY() {
    return this._moveY;
  }

  setScale(val: number) {
    this._scale = val;
  }

  setMoveX(val: number) {
    this._moveX = val;
  }

  setMoveY(val: number) {
    this._moveY = val;
  }
}
