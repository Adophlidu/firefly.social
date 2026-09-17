import { Source, WalletProfileCategory } from '@dimensiondev/enums';
import urlcat from 'urlcat';

import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import type { FireflyProfile } from '#/providers/types/Firefly.js';

/**
 * Carries the wallet address that triggered a prediction activity across the jump to the
 * trader's linked social profile, so the profile page can land on that wallet's predictions
 * tab once its related profiles are loaded.
 */
export const PREDICTIONS_WALLET_REDIRECT_PARAM = 'predictionsWallet';

export function appendPredictionsWalletRedirect(url: string, walletAddress: string) {
    return urlcat(url, { [PREDICTIONS_WALLET_REDIRECT_PARAM]: walletAddress });
}

/** Prefers the wallet that produced the activity; falls back to the account's default wallet. */
export function resolvePredictionsRedirectWalletProfile(profiles: FireflyProfile[], targetWallet: string) {
    const walletProfiles = profiles.filter((profile) => profile.identity.source === Source.Wallet);
    return (
        walletProfiles.find((profile) => profile.identity.id.toLowerCase() === targetWallet.toLowerCase()) ??
        walletProfiles.find((profile) => profile.isDefault) ??
        walletProfiles[0]
    );
}

export function getPredictionsWalletRedirectUrl(profile: FireflyProfile) {
    return getProfileUrl({ source: Source.Wallet, profileId: profile.identity.id }, WalletProfileCategory.Prediction);
}
