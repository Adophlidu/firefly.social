import { FIREFLY_ROOT_URL, SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

import { parseWalletProfileInfo, toNetWorth, type WalletCardData, type WalletCardTarget } from '#/walletCardData.js';

const DEBANK_PROXY_URL = 'https://debank-proxy.r2d2.to';

/** Fetch the compact wallet identity card data from Firefly's public wallet API. */
export async function fetchWalletCard(target: WalletCardTarget, signal?: AbortSignal): Promise<WalletCardData | null> {
    const url = new URL('/v2/wallet/profileinfo', FIREFLY_ROOT_URL);
    url.searchParams.set(target.kind === 'solana' ? 'solanaAddress' : 'walletAddress', target.address);

    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Wallet request failed (${response.status})`);

    const card = parseWalletProfileInfo(await response.json(), target.address, SITE_URL_OFFICIAL);
    if (!card) return null;

    if (target.kind === 'evm') {
        // Net worth is best-effort — a DeBank hiccup must not drop the whole card.
        try {
            const balanceUrl = new URL('/v1/user/total_balance', DEBANK_PROXY_URL);
            balanceUrl.searchParams.set('id', target.address);
            const balanceResponse = await fetch(balanceUrl, { signal });
            if (balanceResponse.ok) {
                const netWorthUsd = toNetWorth(await balanceResponse.json());
                if (netWorthUsd !== undefined) return { ...card, netWorthUsd };
            }
        } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') throw error;
        }
    }

    return card;
}
