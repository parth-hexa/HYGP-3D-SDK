export interface ViewerPerformance {
  adaptiveResolution?: boolean;
  rotationScale?: number;
  fastRotationScale?: number;
  idleRestoreDelay?: number;
  cacheContactShadows?: boolean;
  demandFlatPreview?: boolean;
  /** Host provides observable live placements. Apply them once per frame. */
  livePlacement?: boolean;
}

// Angular speed is measured in radians/second. Hysteresis keeps a single
// gesture from resizing the framebuffer repeatedly around the fast threshold.
export class RotationQuality {
  private moving = 0;
  private fast = 0;
  private quiet = 0;
  private scale = 1;

  sample(speed: number, ms: number, capture: boolean, options: ViewerPerformance) {
    if (capture || ms > 200) {
      this.moving = this.fast = this.quiet = 0;
      return this.scale = 1;
    }
    if (speed < 0.35) {
      this.moving = this.fast = 0;
      this.quiet += ms;
      if (this.quiet >= (options.idleRestoreDelay ?? 120)) this.scale = 1;
      return this.scale;
    }
    this.quiet = 0;
    this.moving += ms;
    this.fast = speed >= 2.5 ? this.fast + ms : 0;
    if (this.moving >= 70) {
      const normal = Math.min(1, Math.max(.85, options.rotationScale ?? .9));
      const fast = Math.min(normal, Math.max(.85, options.fastRotationScale ?? .85));
      this.scale = this.fast >= 70 || (this.scale === fast && speed > 1.6) ? fast : normal;
    }
    return this.scale;
  }
}
