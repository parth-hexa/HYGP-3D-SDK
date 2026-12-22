import { Matrix4, Mesh, type Object3D } from 'three';

// Track only visible casters. Camera motion, lighting and uniform edits do
// not affect the depth pass. Reuse the records across frames.
export class ShadowChanges {
  private records: { mesh: Mesh; geometry: number; version: number; world: Matrix4 }[] = [];
  private count = 0;
  private dirty = false;
  /** Set by changed() when the casters themselves differ, not just moved. */
  reshaped = false;

  private visit = (node: Object3D) => {
    if (!(node instanceof Mesh)) return;
    const geometry = node.geometry.id;
    const version = node.geometry.attributes.position?.version ?? 0;
    const entry = this.records[this.count++];
    if (!entry) {
      this.records.push({ mesh: node, geometry, version, world: node.matrixWorld.clone() });
      this.dirty = true;
      this.reshaped = true;
    } else if (entry.mesh !== node || entry.geometry !== geometry ||
               entry.version !== version || !entry.world.equals(node.matrixWorld)) {
      if (entry.geometry !== geometry || entry.version !== version) this.reshaped = true;
      entry.mesh = node;
      entry.geometry = geometry;
      entry.version = version;
      entry.world.copy(node.matrixWorld);
      this.dirty = true;
    }
  };

  changed(group: Object3D) {
    group.updateWorldMatrix(true, true);
    this.count = 0;
    this.dirty = false;
    this.reshaped = false;
    group.traverseVisible(this.visit);
    if (this.records.length !== this.count) {
      this.records.length = this.count;
      this.dirty = true;
      this.reshaped = true;
    }
    return this.dirty;
  }
}
