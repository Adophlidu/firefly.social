import { useMounted } from '@dimensiondev/hooks/useMounted';
import { nativeBridgeProvider } from '@dimensiondev/native-bridge';

/**
 * Whether the page runs inside the Firefly native app webview. The bridge is
 * absent during SSR and hydration, so it is read only after mount.
 */
export function useNativeApp() {
    return useMounted() && nativeBridgeProvider.supported;
}
