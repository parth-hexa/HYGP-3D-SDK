import { OrbitControls } from './OrbitControls';
import { ProductViewer } from '@hygp/viewer-react';
import { CameraControls } from '@react-three/drei';
import type CameraControlsImpl from 'camera-controls';
import { observer } from 'mobx-react-lite';
import { Suspense, useState } from 'react';
import { useMainContext } from './host';
import { MatchingLeashPreview3D } from './components/Viewer/Canvas/LoadLeash/MatchingLeashPreview3D';
import LoadEnvironment from './components/Viewer/Canvas/SceneEnvironment';

export const LeashCanvas = observer(({setError,setIsLoading,handleReadyChange,retryNonce}: {
  setError: (error: string | null) => void;
  setIsLoading: (loading: boolean) => void;
  handleReadyChange: (ready: boolean) => void;
  retryNonce: number;
}) => {
  const { design3DManager } = useMainContext();
  const [controls, setControls] = useState<CameraControlsImpl | null>(null);
  return (
        <ProductViewer
          profile="leash"
          camera={{
            far: 10000,
            fov: 26,
            near: 0.1,
            position: [0, 0, 300],
          }}
          onCreated={({ gl }) => {
            design3DManager.setLeashCanvasRef(gl.domElement);
          }}
          shadows
          dpr={[1, 1.5]}>
          <color attach="background" args={['#f2e2da']} />
          <Suspense fallback={null}>
            <LoadEnvironment />
            <MatchingLeashPreview3D
              controlsRefOverride={controls}
              onErrorChange={setError}
              onLoadingChange={setIsLoading}
              onReadyToRevealChange={handleReadyChange}
              retryNonce={retryNonce}
            />
          </Suspense>
          <CameraControls impl={OrbitControls} makeDefault ref={setControls} truckSpeed={0} />
        </ProductViewer>

  );
});
