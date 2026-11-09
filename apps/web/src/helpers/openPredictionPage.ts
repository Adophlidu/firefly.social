import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';

import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { type BetEventQuery, createBetEventPath } from '#/helpers/createBetEventPath.js';
import { savePendingPrediction } from '#/helpers/pendingPrediction.js';
import { waitForAuthorization } from '#/helpers/waitForPrivyAuthorization.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

export async function openPredictionPage(slug: string, options: BetEventQuery) {
    if (!useFireflyProfileStore.getState().currentProfileSession) {
        savePendingPrediction(slug, options);
        openLoginModalWithGuard();
        return;
    }
    if (!useFireflyWalletStore.getState().isAuthorized) {
        await waitForAuthorization();
    }
    iframeBridgeProvider.request(
        IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE,
        { path: createBetEventPath(slug, options) },
        { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
    );
    useGlobalState.getState().updateFireflyWalletIsOpen(true);
}
