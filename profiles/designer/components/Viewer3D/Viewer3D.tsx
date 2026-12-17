import { observer } from 'mobx-react-lite';

import { Camera } from './Camera/Camera.';
import { Canvas3D } from './Canvas3D/Canvas3D';
import { Environment } from './Environment/Environment';
import { ModelViewer } from './ModelViewer/ModelViewer';

export const Viewer3D: React.FC<{ orthographic?: boolean }> = observer(
  ({ orthographic = false }) => {
    return (
      <Canvas3D orthographic={orthographic}>
        <Camera orthographic={orthographic} />
        <Environment />
        <ModelViewer orthographic={orthographic} />
      </Canvas3D>
    );
  },
);
