import { captureFrame, CaptureQueue } from '@hygp/viewer-react';
import { makeAutoObservable } from 'mobx';
import { resolveViewerPorts, } from '../../host.js';
import { CameraManager } from './managers/CameraManager.js';
import { DEFAULT_VIEWER_OPTIONS } from './viewerOptions.js';
import { MeshManager } from './managers/MeshManager.js';
import { ModelRotationManager } from './managers/ModelRotationManager.js';
export class Design3DManager {
    constructor(libState, options) {
        this._canvasRef = null;
        this._leashCanvasRef = null;
        this.captures = new CaptureQueue();
        this._isTakingScreenshot = false;
        this._isLoading = false;
        this._show3DSizeGuide = false;
        this._viewerOptions = { ...DEFAULT_VIEWER_OPTIONS };
        this.saveHandler = null; // ← add
        this._libState = libState;
        this.ports = resolveViewerPorts(options?.ports);
        this._meshManager = new MeshManager(libState);
        this._cameraManager = new CameraManager(libState);
        this._engraving3Dmanager =
            libState.engraving?.createManager(libState, () => this.ports) ?? null;
        this._modelRotationManager = new ModelRotationManager(libState);
        // The host and ports are plain references, not observable state.
        makeAutoObservable(this, {
            _libState: false,
            ports: false,
        });
    }
    get cameraManager() {
        return this._cameraManager;
    }
    /** Opt-in features set by the Viewer component. All off by default. */
    get viewerOptions() {
        return this._viewerOptions;
    }
    setViewerOptions(next) {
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
    get engraving3Dmanager() {
        return this._engraving3Dmanager;
    }
    get isLoading() {
        return this._isLoading;
    }
    get isTakingScreenshot() {
        return this._isTakingScreenshot;
    }
    setShow3DSizeGuide(value) {
        this._show3DSizeGuide = value;
    }
    setCanvasRef(canvas) {
        this._canvasRef = canvas;
    }
    get leashCanvasRef() {
        return this._leashCanvasRef;
    }
    setLeashCanvasRef(canvas) {
        this._leashCanvasRef = canvas;
    }
    setSaveHandler(fn) {
        this.saveHandler = fn;
    }
    setIsTakingScreenshot(value) {
        this._isTakingScreenshot = value;
    }
    async captureSourceCanvasAsFile(source, filename = 'preview.webp', backgroundColor = '#e7e5e5') {
        if (!source || source.width === 0 || source.height === 0)
            return null;
        const blob = await captureFrame(source, 'order', backgroundColor);
        return blob ? new File([blob], filename, { type: blob.type }) : null;
    }
    async captureCanvasAsFile(filename = 'preview.webp', backgroundColor = '#e7e5e5') {
        return this.captureSourceCanvasAsFile(this._canvasRef, filename, backgroundColor);
    }
    async captureLeashCanvasAsFile(filename = 'leash-preview.webp') {
        return this.captureSourceCanvasAsFile(this._leashCanvasRef, filename);
    }
    async capturePose(preset) {
        const source = this._canvasRef;
        const controls = this._cameraManager.controllRef;
        if (!source || !controls)
            return null;
        const fitMesh = this._meshManager.fitModelMesh;
        return this.captures.capture({
            controls,
            fitMesh,
            isCurrent: () => this._canvasRef === source &&
                this._cameraManager.controllRef === controls &&
                this._meshManager.fitModelMesh === fitMesh,
            preset,
            setCapturing: (active) => this._cameraManager.setIsTakingScreenshot(active),
            source,
        });
    }
    async takeScreenshot() {
        const blob = await this.capturePose('order');
        return blob ? new File([blob], 'preview.webp', { type: blob.type }) : null;
    }
    async takeBackgroundScreenshot() {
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
