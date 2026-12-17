import { Bloom, EffectComposer, N8AO } from '@react-three/postprocessing';
import { observer } from 'mobx-react-lite';
import { BlendFunction } from 'postprocessing';
import { useRef } from 'react';
import * as THREE from 'three';

import { useMainContext } from '../../../../host';
import { useModel } from '../../../../hooks/useModel';
import { DesignHardware } from '../DesignHardware';
import DesignWebbing from '../DesignWebbing';
import { Stitches } from '../LoadCollar/Stitches';
import WebbingText from '../LoadCollar/WebbingText';
import { LoadContactShadows } from '../LoadContactShadows';
import { RotatingLights } from '../RotatingLights';

interface LoadMartingaleProps {
  url: string;
}

const LoadMartingale = observer(({ url }: LoadMartingaleProps) => {
  const { uiManager } = useMainContext();
  const { webTextMesh, webbingText } = useModel(url);
  const groupRef = useRef<THREE.Object3D>(null);
  return (
    <>
      <group ref={groupRef}>
        <DesignHardware family="martingale" />
        <DesignWebbing texturedName="Martingle" />
        <DesignWebbing texturedName="Web" />
        <WebbingText
          mesh={webTextMesh}
          text={webbingText.text}
          color={webbingText.color}
          fontUrl={webbingText.fontUrl}
          fontSize={webbingText.fontSize}
        />
        <Stitches />
      </group>
      {!uiManager.isLeashSceneActive && groupRef.current && (
        <LoadContactShadows groupRef={groupRef} updateUrl={url} far={100} />
      )}
      {!uiManager.isLeashSceneActive && (
        <>
          <RotatingLights />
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
        </>
      )}
    </>
  );
});

export default LoadMartingale;
