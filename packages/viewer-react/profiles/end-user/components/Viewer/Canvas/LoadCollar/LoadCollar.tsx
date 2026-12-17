import { Html } from '@react-three/drei';
import { Bloom, EffectComposer, N8AO } from '@react-three/postprocessing';
import { observer } from 'mobx-react-lite';
import { BlendFunction } from 'postprocessing';
import { useCallback, useRef } from 'react';
import * as THREE from 'three';

import { useMainContext } from '../../../../host';
import { useModel } from '../../../../hooks/useModel';
import { Feature } from '../../../../catalog';
import { DesignEngraving, DesignHardware } from '../DesignHardware';
import DesignWebbing from '../DesignWebbing';
import { LoadContactShadows } from '../LoadContactShadows';
import { RotatingLights } from '../RotatingLights';
import { SizeGuide3D } from '../SizeGuide3D';
import { CanvasLoader } from '../../../../host';
import { Stitches } from './Stitches';
import WebbingText from './WebbingText';

type LoadCollarProps = {
  url: string;
  plasticUrl: string;
  metalUrl: string | null;
};

export const LoadCollar = observer(
  ({ url, plasticUrl, metalUrl }: LoadCollarProps) => {
    const { webTextMesh, webbingText } = useModel(url, plasticUrl, metalUrl);
    const { designManager, design3DManager, uiManager } = useMainContext();
    const { productManager } = designManager;
    const groupRef = useRef<THREE.Object3D>(null);

    const planeMesh = design3DManager.engraving3Dmanager.planeMesh;
    const centerOfPlane = new THREE.Vector3();
    if (planeMesh) {
      planeMesh.getWorldPosition(centerOfPlane);
    }
    const handleCameraRef = useCallback(
      (group: THREE.Object3D) => {
        if (group) {
          design3DManager.meshManager.setCollarMeshWithSizeGuide(group);
        }
      },
      [design3DManager.meshManager],
    );
    return (
      <>
        <group ref={handleCameraRef}>
          <group ref={groupRef}>
            <DesignHardware family="collar" />
            <Stitches />
            <DesignWebbing texturedName="Web" normalRepeat={[0.7, 0.7]} />
            {designManager.productManager.engravingManager.isEngravingReady &&
            designManager.productManager.engravingManager.showEngraving ? (
              <DesignEngraving />
            ) : (
              planeMesh &&
              !uiManager.isLeashSceneActive &&
              designManager.productManager.activeFeature ===
                Feature.ENGRAVING && (
                <Html
                  transform={true}
                  center
                  occlude={'raycast'}
                  sprite={false}
                  scale={new THREE.Vector3(5, 5, 5)}
                  position={[
                    centerOfPlane.x,
                    centerOfPlane.y,
                    centerOfPlane.z + 1,
                  ]}>
                  <CanvasLoader />
                </Html>
              )
            )}
            <WebbingText
              mesh={webTextMesh}
              text={webbingText.text}
              color={webbingText.color}
              fontUrl={webbingText.fontUrl}
              fontSize={webbingText.fontSize}
            />
          </group>
          <SizeGuide3D
            object={groupRef.current}
            tubeRadius={0.3}
            webTextMesh={webTextMesh}
            sizeData={productManager.sizeManager.selectedSizeData}
            isVisible={
              design3DManager.show3DSizeGuide &&
              !design3DManager.isTakingScreenshot &&
              !uiManager.isLeashSceneActive
            }
          />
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
  },
);
