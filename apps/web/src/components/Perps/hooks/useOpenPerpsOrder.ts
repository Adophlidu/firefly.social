'use client';

import { type PerpsOrderDirection, toPerpsWalletPath } from '@dimensiondev/iframe-bridge';
import { useCallback } from 'react';

import { toDisplayPerpsMarketName } from '#/components/Perps/marketSelection.js';
import { openLoginModal } from '#/controllers/openLoginModal.js';
import { waitForAuthorization } from '#/helpers/waitForPrivyAuthorization.js';
import { useOpenFireflyWallet } from '#/hooks/useOpenFireflyWallet.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

/**
 * Opens the Firefly Wallet order form for a perps market from any page, so a feed row or a
 * profile position leads to an order without a detour through /perpetuals/<coin>.
 *
 * @returns a function taking the coin in raw ("BTC") or market ("BTC-USDC") form.
 */
export function useOpenPerpsOrder() {
    const openFireflyWallet = useOpenFireflyWallet();

    return useCallback(
        async (coin: string, direction: PerpsOrderDirection) => {
            if (!useFireflyProfileStore.getState().currentProfileSession) {
                openLoginModal();
                return;
            }
            // Cold start: the wallet iframe may not have finished its Privy handshake yet.
            if (!useFireflyWalletStore.getState().isAuthorized) await waitForAuthorization();
            openFireflyWallet({
                path: toPerpsWalletPath(
                    {
                        kind: 'place-order',
                        coin: toDisplayPerpsMarketName(coin),
                        direction,
                        requestId: crypto.randomUUID(),
                    },
                    { openId: crypto.randomUUID() },
                ),
            });
        },
        [openFireflyWallet],
    );
}
