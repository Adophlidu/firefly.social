import { useCallback } from 'react';

import { waitForAuthorization } from '#/helpers/waitForPrivyAuthorization.js';
import { useOpenFireflyWallet } from '#/hooks/useOpenFireflyWallet.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

/**
 * Opens the Firefly Wallet drawer at once and navigates it to `path` as soon as the wallet can
 * take the navigation.
 *
 * On a cold page the wallet iframe needs several seconds for its Privy handshake. Waiting for it
 * before showing anything made a click, or a shared `?trade=` link, look as if nothing happened;
 * the drawer now slides in right away and lands on the page once the wallet is ready.
 *
 * @returns whether the navigation was sent. False when the user closed the drawer while waiting.
 */
export function useOpenFireflyWalletWhenReady() {
    const openFireflyWallet = useOpenFireflyWallet();
    const updateFireflyWalletIsOpen = useGlobalState.use.updateFireflyWalletIsOpen();

    return useCallback(
        async (path: string) => {
            updateFireflyWalletIsOpen(true);
            if (!useFireflyWalletStore.getState().isAuthorized) {
                await waitForAuthorization();
                // Closed in the meantime: do not force it back open with a navigation nobody is waiting for.
                if (!useGlobalState.getState().fireflyWalletIsOpen) return false;
            }
            openFireflyWallet({ path });
            return true;
        },
        [openFireflyWallet, updateFireflyWalletIsOpen],
    );
}
