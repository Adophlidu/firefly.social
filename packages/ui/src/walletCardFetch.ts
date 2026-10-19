import { FIREFLY_ROOT_URL, SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';

import { parseWalletProfileInfo, toNetWorth, type WalletCardData, type WalletCardTarget } from '#/walletCardData.js';

/** Fetch the compact wallet identity card data from Firefly's public wallet API. */
export async function fetchWalletCard(target: WalletCardTarget, signal?: AbortSignal): Promise<WalletCardData | null> {
    const url = new URL('/v2/wallet/profileinfo', FIREFLY_ROOT_URL);
    url.searchParams.set(target.kind === 'solana' ? 'solanaAddress' : 'walletAddress', target.address);

    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Wallet request failed (${response.status})`);

    const card = parseWalletProfileInfo(await response.json(), target.address, SITE_URL_OFFICIAL);
    if (!card) return null;

    if (target.kind === 'evm') {
        // Net worth is best-effort — a backend hiccup must not drop the whole card.
        try {
            const summaryUrl = new URL('/v1/wallet/portfolio/summary', FIREFLY_ROOT_URL);
            summaryUrl.searchParams.set('address', target.address.toLowerCase());
            const summaryResponse = await fetch(summaryUrl, { signal });
            if (summaryResponse.ok) {
                const netWorthUsd = toNetWorth(await summaryResponse.json());
                if (netWorthUsd !== undefined) return { ...card, netWorthUsd };
            }
        } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') throw error;
        }
    }

    return card;
}
