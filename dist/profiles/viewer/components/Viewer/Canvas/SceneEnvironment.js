import { jsx as _jsx } from "react/jsx-runtime";
import { Environment } from '@react-three/drei';
import { observer } from 'mobx-react-lite';
import { useMyHdr } from '../../../hooks/useMyHdr.js';
const ENV_HDR_PATH = 'metro_vijzelgracht_1k2.hdr';
export const LoadEnvironment = observer(() => {
    const envMap = useMyHdr(ENV_HDR_PATH, { trackLoading: false });
    if (!envMap)
        return null;
    return (_jsx(Environment, { map: envMap, environmentRotation: [-1.72, 0.13, -0.05], resolution: 1024 }));
});
export default LoadEnvironment;
