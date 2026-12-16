import { openFireflyWallet } from '@dimensiondev/campaign/bridge/openFireflyPage';
import { requestNativeBridge } from '@dimensiondev/campaign/bridge/requestNativeBridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { openFireflyPage } from '#/app/cs2/campaign.js';
import { CS2_CATEGORY_PATH, CS2_NATIVE_CATEGORY_PATH } from '#/app/cs2/constants/cs2Config.js';

/**
 * View Games opens the CS2 prediction sub-category. The native app gets the esports tab instead:
 * neither app can deeplink to a sub-category yet, and the web path only opens a Safari sheet on iOS.
 */
export function openCs2Games(): Promise<void> {
    return openFireflyPage(CS2_CATEGORY_PATH, { nativePath: CS2_NATIVE_CATEGORY_PATH });
}

/** Web path of a predictor's prediction profile: the predictions tab of their Firefly account. */
export function predictorProfilePath(accountId: string) {
    return `/profile/firefly/${encodeURIComponent(accountId.trim())}/trades/predictions`;
}

/** Native deeplink to a wallet's profile, opened on its prediction tab. */
export function walletPredictionProfilePath(address: string) {
    return `/profile/wallet/${encodeURIComponent(address.trim())}/prediction`;
}

/**
 * Opens a predictor's prediction profile: the predictions tab of their Firefly account on the web,
 * and the wallet profile's prediction tab in the native app when the wallet address is known.
 */
export function openPredictorProfile(accountId: string, walletAddress: string | null): Promise<void> {
    return openFireflyPage(predictorProfilePath(accountId), {
        nativePath: walletAddress ? walletPredictionProfilePath(walletAddress) : undefined,
    });
}

/** Goes back out of the event page, to the native screen or the host's previous route. */
export function goBack() {
    if (nativeBridgeProvider.supported) {
        void requestNativeBridge(SupportedMethod.BACK, {}).catch(() => window.history.back());
        return;
    }
    try {
        // Same-origin through the rewrite, so the host's history is reachable.
        window.parent.history.back();
    } catch {
        window.history.back();
    }
}

/**
 * Opens the in-app wallet at Prediction → History → Trading Activities, where reward payouts are
 * listed. Only the web embed can do this; the native app has no wallet deeplink.
 */
export function openRewardHistory(): Promise<void> {
    return openFireflyWallet('/bet/history?tab=trading-activities');
}
