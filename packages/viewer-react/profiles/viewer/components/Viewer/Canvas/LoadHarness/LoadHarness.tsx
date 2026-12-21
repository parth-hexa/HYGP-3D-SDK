import { EffectComposer } from '../../../../FrameQuality';
import { Bloom, N8AO } from '@react-three/postprocessing';
import { observer } from 'mobx-react-lite';
import { BlendFunction } from 'postprocessing';
import { useRef } from 'react';
import * as THREE from 'three';

import { useMainContext } from '../../../../host';
import { useModel } from '../../../../hooks/useModel';
import { useModelRotation } from '../../../../hooks/useModelRotation';
import { DesignHardware } from '../DesignHardware';
import { LoadContactShadows } from '../LoadContactShadows';
import WebGroup from './WebGroup';

interface LoadHarnessProps {
  url: string;
}

const LoadHarness = observer(({ url }: LoadHarnessProps) => {
  const { design3DManager, uiManager } = useMainContext();
  const { modelRotationManager } = design3DManager;
  const groupRef = useRef<THREE.Group | null>(null);
  // Parent of the whole harness assembly; rotated by user drags instead of
  // orbiting the camera (see ModelRotationManager).
  const rotationPivotRef = useRef<THREE.Group | null>(null);
  useModel(url);
  useModelRotation(rotationPivotRef, groupRef);

  return (
    <>
      <group ref={rotationPivotRef}>
        <group ref={groupRef}>
          <DesignHardware family="harness" />
          <WebGroup />
        </group>
      </group>
      {!uiManager.isLeashSceneActive && groupRef.current && (
        <LoadContactShadows
          groupRef={groupRef}
          updateUrl={url}
          far={350}
          getTransformVersion={() => modelRotationManager.orientationVersion}
        />
      )}
      {!uiManager.isLeashSceneActive && (
        <EffectComposer autoClear={false} enableNormalPass>
          <N8AO
            aoRadius={80}
            distanceFalloff={0.1}
            intensity={2}
            screenSpaceRadius={true}
            halfRes={true}
          />
          <Bloom
            mipmapBlur={true}
            intensity={0.4}
            levels={100}
            luminanceThreshold={0.2}
            luminanceSmoothing={200}
            height={300}
            width={300}
            blendFunction={BlendFunction.LIGHTEN}
          />
        </EffectComposer>
      )}
    </>
  );
});

export default LoadHarness;
