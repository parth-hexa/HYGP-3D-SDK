import type * as THREE from 'three';

import { useMainContext, type ViewerTextSize } from '../../../host';

export interface WebbingTextSlotValue {
  text: string;
  color: string;
  fontUrl?: string;
  fontSize: ViewerTextSize;
}

// Renders webbing text through the optional engraving feature. Renders
// nothing when the host has no feature or the product has no text state.
export function WebbingTextSlot({
  mesh,
  webbingText,
  side,
}: {
  mesh: THREE.Mesh | undefined;
  webbingText: WebbingTextSlotValue | null;
  side?: boolean;
}) {
  const { engraving, design3DManager } = useMainContext();
  const Text = engraving?.WebbingText;
  // Opt-in: the Viewer webbingText option turns text on.
  if (!design3DManager.viewerOptions.webbingText) return null;
  if (!Text || !webbingText) return null;
  return (
    <Text
      mesh={mesh}
      text={webbingText.text}
      color={webbingText.color}
      fontUrl={webbingText.fontUrl}
      fontSize={webbingText.fontSize}
      side={side}
    />
  );
}
