import { Environment as DreiEnvironment } from '@react-three/drei';
import { observer } from 'mobx-react-lite';
import React, { useEffect, useState } from 'react';
import * as THREE from 'three';

import { useMainContext } from '../../../host';
import { TextureService } from '../../../services/textureService';
import { Logger } from '../../../host';

export const Environment: React.FC = observer(() => {
  const { loadingManager } = useMainContext();
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadEnv = async () => {
      loadingManager.setLoadingState('hdr', false);
      try {
        const hdrTexture = await TextureService.loadHDR(
          '/assets/texture/metro_vijzelgracht_1k2.hdr',
        );

        hdrTexture.mapping = THREE.EquirectangularReflectionMapping;
        hdrTexture.magFilter = THREE.LinearFilter;
        hdrTexture.minFilter = THREE.NearestFilter;
        hdrTexture.needsUpdate = true;

        if (isMounted) {
          setTexture(hdrTexture);
        }
      } catch (err) {
        Logger.error(
          `[Environment] Failed loading default environment: ${err}`,
        );
      } finally {
        loadingManager.setLoadingState('hdr', true);
      }
    };

    loadEnv();

    return () => {
      isMounted = false;
    };
  }, [loadingManager]);

  if (!texture) {
    return null;
  }

  return (
    <DreiEnvironment>
      <mesh rotation={[-1.86, 0.78, 0.06]} scale={100}>
        <sphereGeometry />
        <meshBasicMaterial
          transparent
          opacity={1}
          map={texture}
          side={THREE.BackSide}
          toneMapped={false}
        />
      </mesh>
    </DreiEnvironment>
  );
});
