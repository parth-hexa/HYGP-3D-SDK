import CameraControls from 'camera-controls';
const ORBIT_SMOOTH_SECONDS = 0.055;
export class OrbitControls extends CameraControls {
    update(delta) {
        const { ROTATE, TOUCH_ROTATE } = CameraControls.ACTION;
        const rotating = this.currentAction === ROTATE || this.currentAction === TOUCH_ROTATE;
        // Camera-controls shares draggingSmoothTime with zoom. Leave it alone
        // during pinch gestures and while a previous wheel input is settling.
        if (!rotating || this.distance !== this._sphericalEnd.radius || this._zoom !== this._zoomEnd) {
            return super.update(delta);
        }
        const original = this.draggingSmoothTime;
        this.draggingSmoothTime = ORBIT_SMOOTH_SECONDS;
        try {
            return super.update(delta);
        }
        finally {
            this.draggingSmoothTime = original;
        }
    }
}
