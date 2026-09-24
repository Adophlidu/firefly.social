import { registerBridgeFrame } from '@dimensiondev/iframe-bridge';
import { type RefCallback, type RefObject, useCallback, useRef } from 'react';

import type { BridgeFrameKind } from '#/constants/bridgeFrames.js';

/**
 * Ref for a same-origin iframe the host takes bridge requests from. The element stays registered
 * under `kind` while it is mounted, so the bridge dispatches its requests under that kind's method
 * policy and ignores frames nobody registered. Pass `elementRef` when the caller also addresses
 * the frame itself; it is kept in sync.
 */
export function useBridgeFrameRef(
    kind: BridgeFrameKind,
    elementRef?: RefObject<HTMLIFrameElement | null>,
): RefCallback<HTMLIFrameElement> {
    const unregisterRef = useRef<(() => void) | undefined>(undefined);

    return useCallback(
        (frame: HTMLIFrameElement | null) => {
            unregisterRef.current?.();
            unregisterRef.current = frame ? registerBridgeFrame(kind, frame) : undefined;
            if (elementRef) elementRef.current = frame;
        },
        [kind, elementRef],
    );
}
