import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { cacheLife } from 'next/cache.js';

import { getWalletProfileByAddressOrEns } from '#/providers/firefly/endpoint/getWalletProfileByAddressOrEns.js';
import type { WalletProfile } from '#/providers/types/Firefly.js';

export async function getWalletProfilePageData(addressOrEns: string): Promise<WalletProfile | null> {
    'use cache';
    cacheLife({ revalidate: 300 });
    const walletProfile = await runInSafeAsync(() => getWalletProfileByAddressOrEns(addressOrEns, false));
    return walletProfile ?? null;
}
