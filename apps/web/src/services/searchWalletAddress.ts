import { FireflyPlatform } from '@dimensiondev/enums';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { trimify } from '@dimensiondev/utils/trimify';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import type { Address } from 'viem';
import { mainnet } from 'viem/chains';
import { getEnsAvatar, getEnsName } from 'wagmi/actions';

// The fallback config shares the mainnet transport with the real config and
// needs no connectors for these read-only ENS lookups, so anonymous searches
// never load the heavy wallet stack.
import { fallbackWagmiConfig } from '#/configs/wagmiFallbackClient.js';
import type { Profile as FireflyProfile } from '#/providers/types/Firefly.js';

export async function searchWalletAddress(address: string): Promise<FireflyProfile | undefined> {
    const trimmed = trimify(address);

    if (isValidAddressEthereum(trimmed)) {
        const ensName = await runInSafeAsync(() =>
            getEnsName(fallbackWagmiConfig, { address: trimmed.toLowerCase() as Address, chainId: mainnet.id }),
        );
        const ensAvatar = ensName
            ? await runInSafeAsync(() => getEnsAvatar(fallbackWagmiConfig, { name: ensName, chainId: mainnet.id }))
            : undefined;

        return {
            platform: FireflyPlatform.Wallet,
            platform_id: trimmed,
            handle: trimmed,
            name: ensName || formatAddress(trimmed, 4),
            avatar: ensAvatar || '',
            hit: true,
            score: 0,
        };
    }

    if (isValidAddressSolana(trimmed)) {
        return {
            platform: FireflyPlatform.Wallet,
            platform_id: trimmed,
            handle: trimmed,
            name: formatAddress(trimmed, 4),
            hit: true,
            score: 0,
        };
    }

    return;
}
