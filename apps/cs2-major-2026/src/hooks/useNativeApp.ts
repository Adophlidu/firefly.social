'use client';

import { nativeBridgeProvider } from '@dimensiondev/native-bridge';

import { useMounted } from '#/hooks/useMounted.js';

/**
 * Whether the page runs inside the Firefly native app webview. The bridge is
 * absent during SSR and hydration, so it is read only after mount.
 */
export function useNativeApp() {
    return useMounted() && nativeBridgeProvider.supported;
}
