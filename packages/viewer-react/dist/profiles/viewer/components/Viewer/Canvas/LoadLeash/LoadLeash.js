import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { observer } from 'mobx-react-lite';
import { useRef } from 'react';
import { useModel } from '../../../../hooks/useModel.js';
import { DesignHardware } from '../DesignHardware.js';
import DesignWebbing from '../DesignWebbing.js';
import { Stitches } from '../LoadCollar/Stitches.js';
import { WebbingTextSlot } from '../WebbingTextSlot.js';
import { LoadContactShadows } from '../LoadContactShadows.js';
const LoadLeash = observer(({ url }) => {
    const { webTextMesh, webbingText } = useModel(url);
    const groupRef = useRef(null);
    return (_jsxs(_Fragment, { children: [_jsxs("group", { ref: groupRef, children: [_jsx(DesignHardware, { family: "leash" }), _jsx(DesignWebbing, { texturedName: "Leash", side: true }), _jsx(WebbingTextSlot, { mesh: webTextMesh, webbingText: webbingText, side: true }), _jsx(Stitches, {})] }), _jsx(LoadContactShadows, { groupRef: groupRef, updateUrl: url, far: 100 })] }));
});
export default LoadLeash;
