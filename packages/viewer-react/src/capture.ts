import { Vector3, type Object3D } from 'three';
// Each Fiber root owns its own render barrier, including simultaneous flat
// and perspective canvases. A sync snapshot never returns a low-res frame.
type Barrier = { ready(): boolean; render(): void };
const barriers = new WeakMap<HTMLCanvasElement, Barrier>();
export function registerCaptureBarrier(canvas: HTMLCanvasElement, barrier: Barrier) {
  barriers.set(canvas, barrier);
  return () => {
    if (barriers.get(canvas) === barrier) barriers.delete(canvas);
  };
}

export function snapshotCanvas(canvas: HTMLCanvasElement) {
  const barrier = barriers.get(canvas);
  if (barrier && !barrier.ready()) return null;
  barrier?.render();
  return canvas.toDataURL('image/png');
}

// The host freezes controls and chooses the active camera before calling.
export async function captureFrame(
  source: HTMLCanvasElement,
  preset: 'order' | 'leash' | 'download',
  backgroundColor = preset === 'download' ? 'transparent' : '#e7e5e5',
): Promise<Blob | null> {
  if (!source.width || !source.height) return null;
  const barrier = barriers.get(source);
  if (barrier) {
    const deadline = performance.now() + 15000;
    while (!barrier.ready()) {
      if (performance.now() >= deadline) return null;
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      if (barriers.get(source) !== barrier) return null;
    }
    barrier.render();
  }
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

function loadImage(src: string, crossOrigin?: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    if (crossOrigin) image.crossOrigin = crossOrigin;
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    image.src = src;
  });
}

/** Bounds of every pixel with alpha, or null for a fully transparent image. */
export function opaqueBounds(
  pixels: ArrayLike<number>,
  width: number,
  height: number,
) {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] === 0) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  return maxX < 0
    ? null
    : { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/** Where the trimmed product sits inside the 2000 px download image. */
export function productImagePlacement(ratio: number, isHarness = false) {
  const size = 2000;
  const padding = 200;
  const availableWidth = size - padding * 2;
  const availableHeight = size - padding * (isHarness ? 4 : 2);
  const width =
    availableWidth / ratio <= availableHeight
      ? availableWidth
      : availableHeight * ratio;
  const height = width / ratio;
  return {
    x: (size - width) / 2,
    y: (size - height) / (isHarness ? 1.2 : 2),
    width,
    height,
  };
}

/**
 * Trim a transparent 'download' capture and composite it between the back and
 * front artwork. Returns null when the capture is empty. The host names and
 * downloads the result.
 */
export async function composeProductImage({
  captureUrl,
  backUrl,
  frontUrl,
  isHarness = false,
}: {
  captureUrl: string;
  backUrl: string;
  frontUrl: string;
  isHarness?: boolean;
}): Promise<Blob | null> {
  const image = await loadImage(captureUrl);
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const crop = opaqueBounds(
    ctx.getImageData(0, 0, canvas.width, canvas.height).data,
    canvas.width,
    canvas.height,
  );
  if (!crop) return null;

  const [back, front] = await Promise.all([
    loadImage(backUrl, 'Anonymous'),
    loadImage(frontUrl, 'Anonymous'),
  ]);
  const output = document.createElement('canvas');
  output.width = 2000;
  output.height = 2000;
  const out = output.getContext('2d')!;
  out.fillStyle = 'white';
  out.fillRect(0, 0, 2000, 2000);
  out.drawImage(back, 0, 0, 2000, 2000);
  const to = productImagePlacement(crop.width / crop.height, isHarness);
  out.drawImage(
    canvas,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    to.x,
    to.y,
    to.width,
    to.height,
  );
  out.drawImage(front, 0, 0, 2000, 2000);
  // 'image/jpg' is not a registered type, so browsers encode PNG. Existing
  // downloads depend on that output.
  return new Promise((resolve) => output.toBlob(resolve, 'image/jpg'));
}
