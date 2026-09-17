import { Source, WalletProfileCategory } from '@dimensiondev/enums';
import urlcat from 'urlcat';

import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import type { FireflyProfile } from '#/providers/types/Firefly.js';

/**
 * Marks the jump to a trader's linked social profile as coming from a prediction activity, so
 * the profile page knows to land on a wallet's predictions tab once its related profiles load.
 */
export const PREDICTIONS_REDIRECT_PARAM = 'predictionsRedirect';

export function appendPredictionsWalletRedirect(url: string) {
    return urlcat(url, { [PREDICTIONS_REDIRECT_PARAM]: 1 });
}

/** Predictions only exist on a wallet profile, so land on the account's first linked wallet. */
export function resolvePredictionsRedirectWalletProfile(profiles: FireflyProfile[]) {
    return profiles.find((profile) => profile.identity.source === Source.Wallet);
}

export function getPredictionsWalletRedirectUrl(profile: FireflyProfile) {
    return getProfileUrl({ source: Source.Wallet, profileId: profile.identity.id }, WalletProfileCategory.Prediction);
}
