import { captureFrame, CaptureQueue } from '@hygp/viewer-react';
import { makeAutoObservable } from 'mobx';

import {
  resolveViewerPorts,
  type ResolvedViewerPorts,
  type ViewerEngravingController,
  type ViewerHost,
  type ViewerPorts,
} from '../../host';
import { CameraManager } from './managers/CameraManager';
import { DEFAULT_VIEWER_OPTIONS, type ViewerOptions } from './viewerOptions';
import { MeshManager } from './managers/MeshManager';
import { ModelRotationManager } from './managers/ModelRotationManager';

export class Design3DManager {
  private _libState: ViewerHost;
  /** Resolved app callbacks. Set by ViewerHostProvider. */
  ports: ResolvedViewerPorts;
  private _cameraManager: CameraManager;
  private _meshManager: MeshManager;
  /** Null when the host has no engraving feature. */
  private _engraving3Dmanager: ViewerEngravingController | null;
  private _modelRotationManager: ModelRotationManager;
  private _canvasRef: HTMLCanvasElement | null = null;
  private _leashCanvasRef: HTMLCanvasElement | null = null;
  private readonly captures = new CaptureQueue();
  private _isTakingScreenshot = false;
  private _isLoading = false;
  private _show3DSizeGuide = false;
  private _viewerOptions: ViewerOptions = { ...DEFAULT_VIEWER_OPTIONS };
  saveHandler: (() => Promise<void>) | null = null; // ← add

  constructor(libState: ViewerHost, options?: { ports?: ViewerPorts }) {
    this._libState = libState;
    this.ports = resolveViewerPorts(options?.ports);
    this._meshManager = new MeshManager(libState);
    this._cameraManager = new CameraManager(libState);
    this._engraving3Dmanager =
      libState.engraving?.createManager(libState, () => this.ports) ?? null;
    this._modelRotationManager = new ModelRotationManager(libState);
    // The host and ports are plain references, not observable state.
    makeAutoObservable<this, '_libState'>(this, {
      _libState: false,
      ports: false,
    });
  }

  get cameraManager() {
    return this._cameraManager;
  }

  /** Opt-in features set by the Viewer component. All off by default. */
  get viewerOptions(): ViewerOptions {
    return this._viewerOptions;
  }

  setViewerOptions(next: Partial<ViewerOptions>) {
    this._viewerOptions = { ...DEFAULT_VIEWER_OPTIONS, ...next };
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

  get engraving3Dmanager(): ViewerEngravingController | null {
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
    this._engraving3Dmanager?.reset();
    this._modelRotationManager.resetRotation();
  }
}
