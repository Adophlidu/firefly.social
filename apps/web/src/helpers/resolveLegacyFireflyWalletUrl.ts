import type { WalletProfiles } from '@dimensiondev/types/firefly';

import { FireflyProfileTab, FireflyTradesFilter } from '#/constants/fireflyProfile.js';
import { getFireflyAccountWallets } from '#/helpers/getFireflyAccountWallets.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';

const TRADES_CATEGORIES = ['activities', 'transactions', 'trades'];
const PREDICTIONS_CATEGORIES = ['prediction', 'predictions', 'bets'];

/**
 * The Firefly profile URL that replaces `/profile/wallet/:address[/:category]` when the address is
 * a Firefly-hosted (Privy) wallet of an account (FW-8439). `category` is undefined for the bare
 * wallet URL. Returns null for any other wallet, which keeps its wallet profile.
 */
export function resolveLegacyFireflyWalletUrl(
    address: string,
    category: string | undefined,
    relatedProfile: Pick<WalletProfiles, 'account' | 'walletProfiles' | 'solanaWalletProfiles'>,
) {
    const uid = relatedProfile.account?.uid;
    if (!uid) return null;

    const { evmAddress, solanaAddress } = getFireflyAccountWallets(relatedProfile);
    const isEvm = !!evmAddress && evmAddress.toLowerCase() === address.toLowerCase();
    // Solana addresses are case-sensitive.
    if (!isEvm && solanaAddress !== address) return null;

    const normalized = category?.toLowerCase();
    if (!normalized) return getFireflyProfileUrl(uid);
    if (TRADES_CATEGORIES.includes(normalized)) return getFireflyProfileUrl(uid, FireflyProfileTab.Trades);
    if (PREDICTIONS_CATEGORIES.includes(normalized)) {
        return getFireflyProfileUrl(uid, FireflyProfileTab.Trades, FireflyTradesFilter.Predictions);
    }
    if (normalized === 'perps') return getFireflyProfileUrl(uid, FireflyProfileTab.Trades, FireflyTradesFilter.Perps);
    return getFireflyProfileUrl(uid);
}
