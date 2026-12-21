// Keeps the framing when the canvas changes size, without touching rotation.

/** Width, height and depth of a world box as seen from a fitted view direction. */
export function fittedFace(
  size: { x: number; y: number; z: number },
  azimuth: number,
  polar: number,
): [width: number, height: number, depth: number] {
  const side = Math.abs(Math.sin(azimuth)) > 0.5;
  const across = side ? size.z : size.x;
  const along = side ? size.x : size.z;
  // Looking from the top or bottom swaps height and depth.
  return Math.abs(Math.cos(polar)) > 0.5
    ? [across, along, size.y]
    : [across, size.y, along];
}

/** The distance that keeps the same zoom relative to the new fit distance. */
export function keepZoom(distance: number, oldFit: number, newFit: number) {
  return newFit * (distance / oldFit);
}
