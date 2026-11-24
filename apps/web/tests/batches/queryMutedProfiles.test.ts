import { FireflyPlatform, Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { queryMutedProfile } from '#/batches/queryMutedProfiles.js';

const mocks = vi.hoisted(() => ({
    getBlockRelation: vi.fn(),
    session: { current: {} as unknown },
}));

vi.mock('#/providers/firefly/endpoint/getBlockRelation.js', () => ({ getBlockRelation: mocks.getBlockRelation }));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: {
        get session() {
            return mocks.session.current;
        },
    },
}));
vi.mock('#/providers/bsky/SessionHolder.js', () => ({ bskySessionHolder: { session: null } }));
vi.mock('#/providers/twitter/SessionHolder.js', () => ({ twitterSessionHolder: { session: null } }));
vi.mock('#/providers/twitter/getProfilesByIdsFromOfficial.js', () => ({ getProfilesByIdsFromOfficial: vi.fn() }));
vi.mock('#/helpers/getCurrentProfileFromStorage.js', () => ({ getCurrentProfileFromStorage: () => undefined }));

describe('queryMutedProfile', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.session.current = {};
    });

    it('batches wallet lookups into one muteRelation request', async () => {
        mocks.getBlockRelation.mockResolvedValue([
            { snsPlatform: FireflyPlatform.Wallet, snsId: '0xaaa', blocked: true },
            { snsPlatform: FireflyPlatform.Wallet, snsId: '0xbbb', blocked: false },
        ]);

        const results = await Promise.all([
            queryMutedProfile(Source.Wallet, '0xaaa', 'viewer'),
            queryMutedProfile(Source.Wallet, '0xbbb', 'viewer'),
        ]);

        expect(results).toEqual([true, false]);
        expect(mocks.getBlockRelation).toHaveBeenCalledTimes(1);
        expect(mocks.getBlockRelation).toHaveBeenCalledWith([
            { snsPlatform: FireflyPlatform.Wallet, snsId: '0xaaa' },
            { snsPlatform: FireflyPlatform.Wallet, snsId: '0xbbb' },
        ]);
    });

    it('matches a checksummed wallet in the response', async () => {
        mocks.getBlockRelation.mockResolvedValue([
            { snsPlatform: FireflyPlatform.Wallet, snsId: '0xAbCdEf0000000000000000000000000000000001', blocked: true },
        ]);

        await expect(
            queryMutedProfile(Source.Wallet, '0xabcdef0000000000000000000000000000000001', 'viewer'),
        ).resolves.toBe(true);
    });

    it('reports not muted without a Firefly session', async () => {
        mocks.session.current = null;

        await expect(queryMutedProfile(Source.Wallet, '0xccc', 'viewer')).resolves.toBe(false);
        expect(mocks.getBlockRelation).not.toHaveBeenCalled();
    });
});
