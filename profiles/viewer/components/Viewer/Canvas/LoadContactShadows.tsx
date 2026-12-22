import { ContactShadows } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { observer } from 'mobx-react-lite';
import { RefObject, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Object3DEventMap } from 'three';

import { ShadowChanges } from '../../../state/shadowChanges';
import { useMainContext, useViewerEventSink } from '../../../host';

/** After the model's own transform update, before default (0) subscribers. */
const SHADOW_BOUNDS_FRAME_PRIORITY = -1;

type LoadContactShadowsProps = {
  groupRef: RefObject<THREE.Object3D<Object3DEventMap> | null>;
  far?: number;
  updateUrl?: string | null;
  /**
   * Optional. For models that rotate at runtime: returns a number that changes
   * whenever the model's transform changes. The shadow plane then follows the
   * model's lowest point, recomputed only on frames where it changed.
   */
  getTransformVersion?: () => number;
};
export const LoadContactShadows = observer(
  ({
    groupRef,
    far,
    updateUrl,
    getTransformVersion,
  }: LoadContactShadowsProps) => {
    const { design3DManager } = useMainContext();
    const cache = useViewerEventSink().performance?.cacheContactShadows;
    const [changes] = useState(() => new ShadowChanges());
    const [moving, setMoving] = useState(false);
    const dynamic = useRef(false);
    const [minY, setMinY] = useState(0);
    const [size, setSize] = useState(new THREE.Vector3());
    const shadowRef = useRef<THREE.Group | null>(null);
    const boundsRef = useRef(new THREE.Box3());
    const lastVersionRef = useRef<number | null>(null);
    const lastShadowRef = useRef<THREE.Group | null>(null);

    // Drei resets its frame counter when props change. Switch to continuous
    // depth updates during motion, and bake one final frame on settling.
    // The plane is sized whenever the meshes change. A new model's meshes can
    // arrive frames after its URL, so one measurement on URL change misses them.
    // Read groupRef only in frames: React detaches refs while a model loads, and
    // nothing renders again when they return.
    useFrame(() => {
      const mesh = groupRef.current;
      if (!mesh) return;
      const changed = changes.changed(mesh);
      if (changes.reshaped) {
        const bounds = boundsRef.current.setFromObject(mesh);
        if (!bounds.isEmpty()) {
          setMinY(bounds.min.y);
          setSize(bounds.getSize(new THREE.Vector3()));
          lastVersionRef.current = null;
        }
      }
      if (cache && dynamic.current !== changed) {
        dynamic.current = changed;
        setMoving(changed);
      }
    }, SHADOW_BOUNDS_FRAME_PRIORITY);

    // Keep the shadow plane under the model's current lowest point. The drei
    // ContactShadows pass follows the moving model. Only the plane height
    // was fixed at load time, so a rotated model sank through or floated above
    // it. Width changes only with the meshes (it is generous: 3x model width) so
    // the shadow render targets are not rebuilt while rotating.
    useFrame(() => {
      const mesh = groupRef.current;
      if (!getTransformVersion || !mesh || !shadowRef.current) return;
      const version = getTransformVersion();
      // A remounted plane (screenshot, model change) starts at the measured
      // height, so it needs one sync even if the model has not moved.
      if (
        version === lastVersionRef.current &&
        shadowRef.current === lastShadowRef.current
      ) {
        return;
      }
      lastVersionRef.current = version;
      lastShadowRef.current = shadowRef.current;

      mesh.updateWorldMatrix(true, true);
      const bounds = boundsRef.current.setFromObject(mesh);
      if (bounds.isEmpty()) return;
      shadowRef.current.position.y = bounds.min.y;
    }, SHADOW_BOUNDS_FRAME_PRIORITY);

    // New bounds re-apply `position` below, so re-sync after it.
    useEffect(() => {
      lastVersionRef.current = null;
    }, [minY, updateUrl]);

    // Nothing to size a plane from until the first meshes are measured.
    return size.x > 0 && !design3DManager.isTakingScreenshot ? (
      <ContactShadows
        ref={shadowRef}
        frames={cache && !moving ? 1 : Infinity}
        key={updateUrl ? updateUrl : ''} // Force remount when updateUrl changes
        position={[0, minY, 0]}
        opacity={0.7}
        scale={0}
        width={Math.max(size.x * 3, 1)}
        height={Math.max(size.x * 3, 1)}
        blur={0.3}
        smooth={true}
        far={far ?? 100}
      />
    ) : null;
  },
);
