// The host freezes controls and chooses the active camera before calling.
export async function captureFrame(source: HTMLCanvasElement, preset:'order'|'leash'|'download',backgroundColor=preset==='download'?'transparent':'#e7e5e5'):Promise<Blob|null> {
    if (!source.width || !source.height) return null;
    const sourceWidth = source.width;
    const sourceHeight = source.height;

    const targetSize = preset==='download'?2000:512;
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

    return new Promise(resolve=>offscreen.toBlob(blob=>resolve(blob?.type==='image/webp'?blob:null),'image/webp',0.92));
}
