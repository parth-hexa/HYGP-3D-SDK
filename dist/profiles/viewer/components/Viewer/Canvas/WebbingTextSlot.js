import { jsx as _jsx } from "react/jsx-runtime";
import { useMainContext } from '../../../host.js';
// Renders webbing text through the optional engraving feature. Renders
// nothing when the host has no feature or the product has no text state.
export function WebbingTextSlot({ mesh, webbingText, side, }) {
    const { engraving, design3DManager } = useMainContext();
    const Text = engraving?.WebbingText;
    // Opt-in: the Viewer webbingText option turns text on.
    if (!design3DManager.viewerOptions.webbingText)
        return null;
    if (!Text || !webbingText)
        return null;
    return (_jsx(Text, { mesh: mesh, text: webbingText.text, color: webbingText.color, fontUrl: webbingText.fontUrl, fontSize: webbingText.fontSize, side: side }));
}
