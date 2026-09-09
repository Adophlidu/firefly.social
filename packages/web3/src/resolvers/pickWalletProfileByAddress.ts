import { isSameEthereumAddress } from '#/utils/isSameAddress.js';

/**
 * Picks a wallet's social profile out of a `/v2/wallet/profileinfo/list` response. The response keys
 * each wallet's entry by its resolved on-chain address, so we match `address` against those keys.
 * Takes the `walletAddress` entries directly and stays generic over the profile shape, so apps/web
 * and apps/wallet can pass their own `WalletProfileInfo` / `WalletProfiles` types.
 */
export function pickWalletProfileByAddress<T>(
    walletAddress: Array<Record<string, T>> | null | undefined,
    address: string,
): T | null {
    const firstEntry = walletAddress?.[0];
    if (!firstEntry) return null;

    for (const key in firstEntry) {
        if (isSameEthereumAddress(key, address)) return firstEntry[key];
    }

    return null;
}
