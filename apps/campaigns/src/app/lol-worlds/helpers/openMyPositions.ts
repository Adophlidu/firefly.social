import { isEmbedded } from '@dimensiondev/campaign/bridge/isEmbedded';
import { openFireflyWallet } from '@dimensiondev/campaign/bridge/openFireflyPage';
import { polymarketProfilePath } from '@dimensiondev/campaign/polymarket/paths';
import { nativeBridgeProvider } from '@dimensiondev/native-bridge';

import { openFireflyPage } from '#/app/lol-worlds/campaign.js';

/**
 * Opens the signed-in user's positions:
 *  - native Firefly app → Polymarket portfolio screen
 *    (`/polymarket/bets` is the deep link both native apps intercept)
 *  - firefly.social iframe embed → the Firefly Wallet on the predictions page
 *  - standalone browser → web prediction profile in a new tab
 */
export async function openMyPositions(address: string): Promise<void> {
    const profilePath = polymarketProfilePath(address);

    if (nativeBridgeProvider.supported) {
        await openFireflyPage(profilePath, { nativePath: '/polymarket/bets' });
        return;
    }

    if (isEmbedded()) {
        await openFireflyWallet('/bet');
        return;
    }

    await openFireflyPage(profilePath);
}
