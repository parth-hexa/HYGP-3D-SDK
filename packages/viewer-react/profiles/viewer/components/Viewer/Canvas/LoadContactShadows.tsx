import { ContactShadows } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { observer } from 'mobx-react-lite';
import { RefObject, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Object3DEventMap } from 'three';

import { useMainContext } from '../../../host';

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
    const [minY, setMinY] = useState(0);
    const [size, setSize] = useState(new THREE.Vector3());
    const shadowRef = useRef<THREE.Group | null>(null);
    const boundsRef = useRef(new THREE.Box3());
    const lastVersionRef = useRef<number | null>(null);
    const lastShadowRef = useRef<THREE.Group | null>(null);
    const mesh = groupRef?.current ?? null;

    useEffect(() => {
      const applyBounds = (bounds: THREE.Box3) => {
        if (bounds.isEmpty()) {
          setMinY(0);
          setSize(new THREE.Vector3());
          return;
        }
        setMinY(bounds.min.y);
        const size = new THREE.Vector3();
        bounds.getSize(size);
        setSize(size);
      };

      const frame = requestAnimationFrame(() => {
        const group = mesh;
        if (!group) return;

        group.updateWorldMatrix(true, true);

        applyBounds(new THREE.Box3().setFromObject(group));
      });

      return () => cancelAnimationFrame(frame);
    }, [mesh, updateUrl]);

    // Keep the shadow plane under the model's current lowest point. The drei
    // ContactShadows pass already re-renders every frame; only the plane height
    // was fixed at load time, so a rotated model sank through or floated above
    // it. Width stays as computed at load (it is generous: 3x model width) so
    // the shadow render targets are not rebuilt while rotating.
    useFrame(() => {
      if (!getTransformVersion || !mesh || !shadowRef.current) return;
      const version = getTransformVersion();
      // A remounted plane (screenshot, model change) starts at the load-time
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

    // New load-time bounds re-apply `position` below, so re-sync after it.
    useEffect(() => {
      lastVersionRef.current = null;
    }, [minY, updateUrl]);

    if (!mesh) return null;

    return !design3DManager.isTakingScreenshot ? (
      <ContactShadows
        ref={shadowRef}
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
