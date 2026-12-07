import type {
    PlatformIdentityKey,
    WalletProfile,
    WalletProfileResponse,
    WalletProfiles,
} from '@dimensiondev/types/firefly';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import urlcat from 'urlcat';

import { convertBskyHandleToDid } from '#/providers/bsky/convertBskyHandleToDid.js';
import type { FireflyFetcher } from '#/providers/firefly/FireflyFetcher.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { WalletsStatusResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

const WALLET_PROFILES_FALLBACK: WalletProfiles = {
    walletProfiles: [],
    lensProfilesV3: [],
    farcasterProfiles: [],
    twitterProfiles: [],
    solanaWalletProfiles: [],
    bskyProfiles: [],
};

async function getWalletsStatus(addresses: string[], fetcher: FireflyFetcher) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/wallet/status');
    const response = await fetcher.fetch<WalletsStatusResponse>(
        url,
        {
            method: 'POST',
            body: JSON.stringify({
                addresses,
            }),
        },
        // Global wallet-hack status (not viewer-specific) rendered inside the ISR-cached profile
        // page — never attach a session token, or an authenticated variant leaks into the cache.
        { withSession: false },
    );
    return resolveFireflyResponseData(response);
}

async function getWalletProfileWithHacked(
    profiles: WalletProfile[],
    fetcher: FireflyFetcher,
    prefetched?: { address: string; statuses: WalletsStatusResponse['data'] | null },
) {
    const prefetchedStatuses = prefetched?.statuses ?? null;
    const missingAddresses =
        prefetched && prefetchedStatuses
            ? profiles.map((x) => x.address).filter((address) => !isSameAddress(address, prefetched.address))
            : profiles.map((x) => x.address);
    const extraStatuses = missingAddresses.length ? await getWalletsStatus(missingAddresses, fetcher) : [];
    const walletsStatus = prefetchedStatuses ? [...prefetchedStatuses, ...extraStatuses] : extraStatuses;
    return profiles.map<WalletProfile>((profile) => ({
        ...profile,
        hacked: walletsStatus.some((x) => isSameAddress(x.address, profile.address) && x.is_hack),
    }));
}

async function resolveRelatedProfileParams(options?: Partial<Record<PlatformIdentityKey, string>>) {
    if (options?.bskyHandle) {
        const did = await convertBskyHandleToDid(options.bskyHandle);
        if (did) options.bskyDid = did;
    }
    return options || {};
}

export async function getAllRelatedProfileInfo(
    options?: Partial<Record<PlatformIdentityKey, string>>,
    isAuthRequired?: boolean,
    fetcher: FireflyFetcher = fireflySessionHolder,
) {
    const params = await resolveRelatedProfileParams(options);
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/wallet/profileinfo', params);
    const prefetchedAddress =
        params.walletAddress && isValidAddressEthereum(params.walletAddress) ? params.walletAddress : undefined;
    // Overlap /v2/wallet/status with /v2/wallet/profileinfo when the EVM address is already known.
    const prefetchedStatusPromise = prefetchedAddress
        ? getWalletsStatus([prefetchedAddress], fetcher).catch(() => null)
        : undefined;
    const response = await fetcher.fetch<WalletProfileResponse>(
        url,
        {
            next: {
                revalidate: 300,
            },
        },
        {
            withSession: isAuthRequired,
        },
    );
    const data = resolveFireflyResponseData(response) || WALLET_PROFILES_FALLBACK;
    if (data.walletProfiles.length) {
        const prefetchedStatuses = prefetchedStatusPromise ? await prefetchedStatusPromise : null;
        data.walletProfiles = await getWalletProfileWithHacked(
            data.walletProfiles,
            fetcher,
            prefetchedAddress ? { address: prefetchedAddress, statuses: prefetchedStatuses } : undefined,
        );
    }
    return data;
}
