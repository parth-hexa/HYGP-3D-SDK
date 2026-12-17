import { Vector3, type Object3D } from 'three';
// The host freezes controls and chooses the active camera before calling.
export async function captureFrame(
  source: HTMLCanvasElement,
  preset: 'order' | 'leash' | 'download',
  backgroundColor = preset === 'download' ? 'transparent' : '#e7e5e5',
): Promise<Blob | null> {
  if (!source.width || !source.height) return null;
  const sourceWidth = source.width;
  const sourceHeight = source.height;

  const targetSize = preset === 'download' ? 2000 : 512;
  const offscreen = document.createElement('canvas');
  offscreen.width = targetSize;
  offscreen.height = targetSize;

  const ctx = offscreen.getContext('2d');
  if (!ctx) return null;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, targetSize, targetSize);

  const scale = Math.min(targetSize / sourceWidth, targetSize / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  const offsetX = (targetSize - drawWidth) / 2;
  const offsetY = (targetSize - drawHeight) / 2;

  ctx.drawImage(source, offsetX, offsetY, drawWidth, drawHeight);

  return new Promise((resolve) =>
    offscreen.toBlob(
      (blob) => resolve(blob?.type === 'image/webp' ? blob : null),
      'image/webp',
      0.92,
    ),
  );
}

// Structural subset of camera-controls keeps the library independent of Drei.
export interface CaptureControls {
  toJSON(): string;
  fromJSON(state: string, transition: boolean): unknown;
  getTarget(out: Vector3): Vector3;
  getPosition(out: Vector3): Vector3;
  fitToBox(
    mesh: Object3D,
    transition: boolean,
    options?: {
      cover: boolean;
      paddingTop: number;
      paddingBottom: number;
      paddingLeft: number;
      paddingRight: number;
    },
  ): Promise<unknown>;
  rotateTo(
    azimuth: number,
    polar: number,
    transition: boolean,
  ): Promise<unknown>;
  setPosition(
    x: number,
    y: number,
    z: number,
    transition: boolean,
  ): Promise<unknown>;
  setTarget(
    x: number,
    y: number,
    z: number,
    transition: boolean,
  ): Promise<unknown>;
}

export type CameraCapture = {
  controls: CaptureControls;
  source: HTMLCanvasElement;
  preset: 'order' | 'download';
  fitMesh?: Object3D;
  setCapturing: (active: boolean) => void;
  isCurrent: () => boolean;
  signal?: AbortSignal;
};

export class CaptureQueue {
  private tail = Promise.resolve();
  capture(request: CameraCapture) {
    const result = this.tail.then(() => this.run(request));
    this.tail = result.then(
      () => {},
      () => {},
    );
    return result;
  }

  private async run({
    controls,
    source,
    fitMesh,
    preset,
    setCapturing,
    isCurrent,
    signal,
  }: CameraCapture) {
    const valid = () => !signal?.aborted && isCurrent();
    if (!valid()) return null;
    const snapshot = controls.toJSON();
    const target =
      preset === 'download' ? controls.getTarget(new Vector3()) : null;
    setCapturing(true);
    try {
      if (fitMesh)
        await controls.fitToBox(
          fitMesh,
          false,
          target
            ? {
                cover: false,
                paddingBottom: 0,
                paddingTop: 0,
                paddingLeft: 0,
                paddingRight: 0,
              }
            : undefined,
        );
      if (!valid()) return null;
      await controls.rotateTo(0.2, Math.PI / 2.2, true);
      if (!valid()) return null;
      if (target) {
        const position = controls.getPosition(new Vector3());
        await controls.setPosition(
          position.x * 1.5,
          position.y * 1.2,
          position.z * 1.2,
          true,
        );
        if (!valid()) return null;
        await controls.setTarget(target.x, target.y, target.z, true);
      }
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      );
      if (!valid()) return null;
      const blob = await captureFrame(source, preset);
      return valid() ? blob : null;
    } finally {
      try {
        if (isCurrent()) await controls.fromJSON(snapshot, true);
      } finally {
        setCapturing(false);
      }
    }
  }
}
