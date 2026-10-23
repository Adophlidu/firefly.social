'use client';

import { nativeBridgeProvider } from '@dimensiondev/native-bridge';

import { useMounted } from '#/hooks/useMounted.js';

/**
 * Whether the page runs inside the Firefly native app webview. The native
 * bridge is injected before any page script runs, but it is absent during
 * SSR and the hydration pass — reading it directly in render would mismatch.
 */
export function useNativeApp() {
    return useMounted() && nativeBridgeProvider.supported;
}
