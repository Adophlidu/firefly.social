import { useCallback } from 'react';

import { usePathname } from '#/esm/navigation.js';
import {
    getContextualWalletPathForPathname,
    getRegisteredContextualWalletPath,
} from '#/helpers/contextualWalletPath.js';
import { waitForAuthorization } from '#/helpers/waitForPrivyAuthorization.js';
import { useOpenFireflyWallet } from '#/hooks/useOpenFireflyWallet.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

// Shared by every open affordance (the dock and the mobile tab bar), so two taps from
// different entry points still count as one pending open.
let isOpening = false;

/**
 * Opens the Firefly Wallet panel. FW-8151: on prediction/perps surfaces it opens straight into
 * the matching Prediction Profile, market order panel, or perps Buy/Long panel instead of
 * whatever page the wallet last rested on.
 */
export function useOpenContextualFireflyWallet() {
    const pathname = usePathname();
    const openFireflyWallet = useOpenFireflyWallet();
    const updateFireflyWalletIsOpen = useGlobalState.use.updateFireflyWalletIsOpen();

    return useCallback(async () => {
        // Re-entrancy guard: a second tap while a cold-start auth wait is pending would send a
        // second navigation (and its telemetry open event) for the same intent.
        if (isOpening) return;
        isOpening = true;

        try {
            let path: string | undefined;
            try {
                path = getContextualWalletPathForPathname(pathname) ?? getRegisteredContextualWalletPath();
            } catch {
                // The open itself must never be blocked by deep-link path computation.
                path = undefined;
            }

            updateFireflyWalletIsOpen(true);
            if (!path) return;
            // Cold start: the wallet iframe may not have finished its Privy handshake yet.
            if (!useFireflyWalletStore.getState().isAuthorized) await waitForAuthorization();
            // Abandonment guard: the user (or the wallet-disabled-path effect) may have closed the
            // wallet while we waited — don't force it back open with a stale navigation.
            if (!useGlobalState.getState().fireflyWalletIsOpen) return;
            openFireflyWallet({ path });
        } finally {
            isOpening = false;
        }
    }, [openFireflyWallet, pathname, updateFireflyWalletIsOpen]);
}
