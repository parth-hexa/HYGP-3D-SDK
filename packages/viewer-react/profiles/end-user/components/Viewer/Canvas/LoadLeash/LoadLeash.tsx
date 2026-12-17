import { observer } from 'mobx-react-lite';
import { useRef } from 'react';
import * as THREE from 'three';

import { useModel } from '../../../../hooks/useModel';
import { DesignHardware } from '../DesignHardware';
import DesignWebbing from '../DesignWebbing';
import { Stitches } from '../LoadCollar/Stitches';
import WebbingText from '../LoadCollar/WebbingText';
import { LoadContactShadows } from '../LoadContactShadows';

interface LoadLeashProps {
  url: string;
}

const LoadLeash = observer(({ url }: LoadLeashProps) => {
  const { webTextMesh, webbingText } = useModel(url);
  const groupRef = useRef<THREE.Object3D>(null);

  return (
    <>
      <group ref={groupRef}>
        <DesignHardware family="leash" />
        <DesignWebbing texturedName="Leash" side={true} />
        <WebbingText
          mesh={webTextMesh}
          text={webbingText.text}
          color={webbingText.color}
          fontUrl={webbingText.fontUrl}
          fontSize={webbingText.fontSize}
          side={true}
        />
        <Stitches />
      </group>
      {groupRef.current && (
        <LoadContactShadows groupRef={groupRef} updateUrl={url} far={100} />
      )}
    </>
  );
});

export default LoadLeash;
