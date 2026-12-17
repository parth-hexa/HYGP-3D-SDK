import { captureFrame, CaptureQueue } from '@hygp/viewer-react';
import { makeAutoObservable } from 'mobx';

import { StateManager } from '../../host';
import { CameraManager } from './managers/CameraManager';
import { Engraving3Dmanager } from './managers/Engraving3Dmanager';
import { MeshManager } from './managers/MeshManager';
import { ModelRotationManager } from './managers/ModelRotationManager';

export class Design3DManager {
  private _libState: StateManager;
  private _cameraManager: CameraManager;
  private _meshManager: MeshManager;
  private _engraving3Dmanager: Engraving3Dmanager;
  private _modelRotationManager: ModelRotationManager;
  private _canvasRef: HTMLCanvasElement | null = null;
  private _leashCanvasRef: HTMLCanvasElement | null = null;
  private readonly captures = new CaptureQueue();
  private _isTakingScreenshot = false;
  private _isLoading = false;
  private _show3DSizeGuide = false;
  saveHandler: (() => Promise<void>) | null = null; // ← add

  constructor(libState: StateManager) {
    this._libState = libState;
    this._meshManager = new MeshManager(libState);
    this._cameraManager = new CameraManager(libState);
    this._engraving3Dmanager = new Engraving3Dmanager(libState);
    this._modelRotationManager = new ModelRotationManager(libState);
    makeAutoObservable(this);
  }

  get cameraManager() {
    return this._cameraManager;
  }

  get show3DSizeGuide() {
    return this._show3DSizeGuide;
  }

  get modelRotationManager() {
    return this._modelRotationManager;
  }

  get meshManager() {
    return this._meshManager;
  }

  get engraving3Dmanager() {
    return this._engraving3Dmanager;
  }

  get isLoading() {
    return this._isLoading;
  }
  get isTakingScreenshot() {
    return this._isTakingScreenshot;
  }

  setShow3DSizeGuide(value: boolean) {
    this._show3DSizeGuide = value;
  }
  setCanvasRef(canvas: HTMLCanvasElement) {
    this._canvasRef = canvas;
  }

  get leashCanvasRef() {
    return this._leashCanvasRef;
  }

  setLeashCanvasRef(canvas: HTMLCanvasElement | null) {
    this._leashCanvasRef = canvas;
  }

  setSaveHandler(fn: () => Promise<void>) {
    this.saveHandler = fn;
  }
  setIsTakingScreenshot(value: boolean) {
    this._isTakingScreenshot = value;
  }

  private async captureSourceCanvasAsFile(
    source: HTMLCanvasElement | null,
    filename = 'preview.webp',
    backgroundColor = '#e7e5e5',
  ): Promise<File | null> {
    if (!source || source.width === 0 || source.height === 0) return null;

    const blob = await captureFrame(source, 'order', backgroundColor);
    return blob ? new File([blob], filename, { type: blob.type }) : null;
  }

  async captureCanvasAsFile(
    filename = 'preview.webp',
    backgroundColor = '#e7e5e5',
  ): Promise<File | null> {
    return this.captureSourceCanvasAsFile(
      this._canvasRef,
      filename,
      backgroundColor,
    );
  }

  async captureLeashCanvasAsFile(
    filename = 'leash-preview.webp',
  ): Promise<File | null> {
    return this.captureSourceCanvasAsFile(this._leashCanvasRef, filename);
  }

  private async capturePose(preset: 'order' | 'download') {
    const source = this._canvasRef;
    const controls = this._cameraManager.controllRef;
    if (!source || !controls) return null;
    const fitMesh = this._meshManager.fitModelMesh;
    return this.captures.capture({
      controls,
      fitMesh,
      isCurrent: () =>
        this._canvasRef === source &&
        this._cameraManager.controllRef === controls &&
        this._meshManager.fitModelMesh === fitMesh,
      preset,
      setCapturing: (active) =>
        this._cameraManager.setIsTakingScreenshot(active),
      source,
    });
  }

  async takeScreenshot(): Promise<File | null> {
    const blob = await this.capturePose('order');
    return blob ? new File([blob], 'preview.webp', { type: blob.type }) : null;
  }

  async takeBackgroundScreenshot(): Promise<string | null> {
    const blob = await this.capturePose('download');
    return blob ? URL.createObjectURL(blob) : null;
  }

  reset() {
    this._cameraManager.reset();
    this._meshManager.reset();
    this._engraving3Dmanager.reset();
    this._modelRotationManager.resetRotation();
  }
}
