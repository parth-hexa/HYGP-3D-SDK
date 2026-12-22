import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { HarnessBase, HarnessBelt, HarnessBottom } from '@hygp/viewer-react';
import { observer } from 'mobx-react-lite';
import { useMainContext } from '../../../../host.js';
import { useMyTexture } from '../../../../hooks/useMyTexture.js';
import DesignWebbing from '../DesignWebbing.js';
const WebGroup = observer(() => {
    const { design3DManager: { meshManager }, } = useMainContext();
    const base = useMyTexture('base2Normal.webp');
    const belt = useMyTexture('beltNormal.webp');
    const normal = useMyTexture('bottomNormal.webp');
    const color = useMyTexture('bottomBasecolor.webp');
    const metallic = useMyTexture('bottomMetallic.webp');
    return (_jsxs(_Fragment, { children: [_jsx(DesignWebbing, { texturedName: 'base1', side: true, normalMapPath: 'base1Normal.webp', normalRepeat: [1, 1], useLegacyHarnessTransform: true }), _jsx(DesignWebbing, { texturedName: 'base1Part', side: true, normalMapPath: 'base2Normal.webp', normalRepeat: [1, 1], useLegacyHarnessTransform: true }), _jsx(HarnessBelt, { belts: meshManager.beltsMesh, beltNormalMap: belt }), _jsx(HarnessBottom, { bottom: meshManager.bottomMesh, baseColorMap: color, normalMap: normal, metallicMap: metallic }), _jsx(HarnessBase, { base: meshManager.base2Mesh, normalMap: base })] }));
});
export default WebGroup;
