import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { FireflyFetcher } from '#/providers/firefly/FireflyFetcher.js';
import { getAllRelatedProfileInfo } from '#/providers/firefly/endpoint/getAllRelatedProfileInfo.js';

vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://api.example.com' } }));

const PRIMARY_EVM = '0x1111111111111111111111111111111111111111';
const SECONDARY_EVM = '0x2222222222222222222222222222222222222222';

function createProfileResponse(addresses: string[]) {
    return {
        code: 0,
        data: {
            walletProfiles: addresses.map((address) => ({
                address,
                blockchain: 'ethereum',
                is_connected: true,
                verifiedSources: [],
            })),
            solanaWalletProfiles: [],
            lensProfilesV3: [],
            farcasterProfiles: [],
            twitterProfiles: [],
            bskyProfiles: [],
        },
    };
}

describe('getAllRelatedProfileInfo', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('prefetches /v2/wallet/status in parallel for an EVM walletAddress without a second status call', async () => {
        const profileDeferred = Promise.withResolvers<ReturnType<typeof createProfileResponse>>();
        const fetchMock = vi.fn((url: string, init?: RequestInit) => {
            if (url.includes('/v2/wallet/profileinfo')) return profileDeferred.promise;
            if (url.includes('/v2/wallet/status')) {
                const { addresses } = JSON.parse(String(init?.body)) as { addresses: string[] };
                return Promise.resolve({
                    code: 0,
                    data: addresses.map((address) => ({ address, is_hack: address === PRIMARY_EVM })),
                });
            }
            throw new Error(`Unexpected url: ${url}`);
        });
        const fetcher = { fetch: fetchMock } as unknown as FireflyFetcher;

        const pending = getAllRelatedProfileInfo({ walletAddress: PRIMARY_EVM }, false, fetcher);

        // Status starts before profileinfo resolves.
        await vi.waitFor(() => {
            expect(fetchMock).toHaveBeenCalledTimes(2);
        });
        expect(fetchMock.mock.calls.some(([url]) => url.includes('/v2/wallet/status'))).toBe(true);

        profileDeferred.resolve(createProfileResponse([PRIMARY_EVM]));
        const result = await pending;

        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(result.walletProfiles[0]?.hacked).toBe(true);
    });

    it('fetches only missing wallet statuses when profileinfo returns additional wallets', async () => {
        const statusCalls: string[][] = [];
        const fetchMock = vi.fn((url: string, init?: RequestInit) => {
            if (url.includes('/v2/wallet/profileinfo')) {
                return Promise.resolve(createProfileResponse([PRIMARY_EVM, SECONDARY_EVM]));
            }
            if (url.includes('/v2/wallet/status')) {
                const { addresses } = JSON.parse(String(init?.body)) as { addresses: string[] };
                statusCalls.push(addresses);
                return Promise.resolve({
                    code: 0,
                    data: addresses.map((address) => ({ address, is_hack: address === SECONDARY_EVM })),
                });
            }
            throw new Error(`Unexpected url: ${url}`);
        });
        const fetcher = { fetch: fetchMock } as unknown as FireflyFetcher;

        const result = await getAllRelatedProfileInfo({ walletAddress: PRIMARY_EVM }, false, fetcher);

        expect(statusCalls).toEqual([[PRIMARY_EVM], [SECONDARY_EVM]]);
        expect(result.walletProfiles.map((wallet) => wallet.hacked)).toEqual([false, true]);
    });

    it('does not speculatively prefetch wallet status when walletAddress is an ENS name', async () => {
        const profileDeferred = Promise.withResolvers<ReturnType<typeof createProfileResponse>>();
        const fetchMock = vi.fn((url: string) => {
            if (url.includes('/v2/wallet/profileinfo')) return profileDeferred.promise;
            if (url.includes('/v2/wallet/status')) {
                return Promise.resolve({ code: 0, data: [{ address: PRIMARY_EVM, is_hack: false }] });
            }
            throw new Error(`Unexpected url: ${url}`);
        });
        const fetcher = { fetch: fetchMock } as unknown as FireflyFetcher;

        const pending = getAllRelatedProfileInfo({ walletAddress: 'vitalik.eth' }, false, fetcher);

        await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
        expect(fetchMock.mock.calls[0]?.[0]).toContain('/v2/wallet/profileinfo');

        profileDeferred.resolve(createProfileResponse([PRIMARY_EVM]));
        await pending;

        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('retries wallet status for all addresses if the speculative prefetch fails', async () => {
        let statusAttempts = 0;
        const fetchMock = vi.fn((url: string) => {
            if (url.includes('/v2/wallet/profileinfo')) {
                return Promise.resolve(createProfileResponse([PRIMARY_EVM]));
            }
            if (url.includes('/v2/wallet/status')) {
                statusAttempts += 1;
                if (statusAttempts === 1) return Promise.reject(new Error('transient status error'));
                return Promise.resolve({ code: 0, data: [{ address: PRIMARY_EVM, is_hack: true }] });
            }
            throw new Error(`Unexpected url: ${url}`);
        });
        const fetcher = { fetch: fetchMock } as unknown as FireflyFetcher;

        const result = await getAllRelatedProfileInfo({ walletAddress: PRIMARY_EVM }, false, fetcher);

        expect(statusAttempts).toBe(2);
        expect(result.walletProfiles[0]?.hacked).toBe(true);
    });
});
