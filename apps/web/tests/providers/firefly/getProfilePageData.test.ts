import { NetworkType, Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getProfilePageData } from '#/providers/firefly/metadata/getProfilePageData.js';
import { getWalletProfilePageData } from '#/providers/firefly/metadata/getWalletProfilePageData.js';

const { cacheLife, getAllRelatedProfilesWithDefault, getSocialProfileResultByHandle, withServerDeadline } = vi.hoisted(
    () => ({
        cacheLife: vi.fn(),
        getAllRelatedProfilesWithDefault: vi.fn(),
        getSocialProfileResultByHandle: vi.fn(),
        withServerDeadline: vi.fn(),
    }),
);

vi.mock('next/cache.js', () => ({ cacheLife }));
vi.mock('#/services/getAllRelatedProfilesWithDefault.js', () => ({ getAllRelatedProfilesWithDefault }));
vi.mock('#/providers/firefly/metadata/getSocialProfilePageData.js', () => ({ getSocialProfileResultByHandle }));
vi.mock('#/helpers/withDeadline.js', () => ({
    PROFILE_PAGE_DATA_DEADLINE_MS: 5_000,
    withServerDeadline,
}));

const EMPTY_RELATED = {
    account: null,
    walletProfiles: [],
    solanaWalletProfiles: [],
    farcasterProfiles: [],
    lensProfilesV3: [],
    twitterProfiles: [],
    bskyProfiles: [],
};

describe('getProfilePageData', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getAllRelatedProfilesWithDefault.mockResolvedValue(EMPTY_RELATED);
        withServerDeadline.mockImplementation(async (load: () => Promise<unknown>) => ({
            done: true,
            value: await load(),
        }));
    });

    it('loads public profile and related account data concurrently', async () => {
        let resolveRelatedProfiles!: (value: unknown) => void;
        getAllRelatedProfilesWithDefault.mockReturnValue(
            new Promise((resolve) => {
                resolveRelatedProfiles = resolve;
            }),
        );
        getSocialProfileResultByHandle.mockResolvedValue({
            kind: 'active',
            profile: { source: Source.Bsky, profileId: 'did:plc:test' },
        });

        const pending = getProfilePageData(Source.Bsky, 'alice.bsky.social');
        await vi.waitFor(() => expect(getSocialProfileResultByHandle).toHaveBeenCalledTimes(1));

        resolveRelatedProfiles(EMPTY_RELATED);
        const result = await pending;

        expect(result.socialProfile).toMatchObject({ source: Source.Bsky, profileId: 'did:plc:test' });
        expect(result.accountSuspended).toBe(false);
        expect(cacheLife).toHaveBeenCalledWith({ revalidate: 300 });
    });

    it('does not put a login-required profile into the shared cache entry', async () => {
        const result = await getProfilePageData(Source.Twitter, 'jack', false);

        expect(getSocialProfileResultByHandle).not.toHaveBeenCalled();
        expect(result.socialProfile).toBeNull();
        expect(result.accountSuspended).toBe(false);
    });

    it('maps a suspended result from the cached social fetch', async () => {
        getSocialProfileResultByHandle.mockResolvedValue({ kind: 'suspended' });

        const result = await getProfilePageData(Source.Farcaster, 'banned-profile');

        expect(result.accountSuspended).toBe(true);
        expect(result.socialProfile).toBeNull();
    });

    it('flags a missing account so the layout can render a 404', async () => {
        getSocialProfileResultByHandle.mockResolvedValue({ kind: 'not-found' });

        const result = await getProfilePageData(Source.Lens, 'missing');

        expect(result.accountNotFound).toBe(true);
        expect(result.socialProfile).toBeNull();
    });

    it('propagates a transient profile error instead of swallowing it', async () => {
        getSocialProfileResultByHandle.mockRejectedValue(new Error('upstream unavailable'));

        await expect(getProfilePageData(Source.Bsky, 'alice.bsky.social')).rejects.toThrow('upstream unavailable');
    });
    describe('Firefly account missing from the lookup (FW-8400)', () => {
        const WALLET = '0x1111111111111111111111111111111111111111';
        const walletProfile = { address: WALLET, blockchain: 'ethereum', is_connected: true, verifiedSources: [] };
        const pageRelated = {
            ...EMPTY_RELATED,
            fireflyAccountId: 'account-uuid',
            walletProfiles: [walletProfile],
            twitterProfiles: [
                { twitter_id: '1', handle: 'one' },
                { twitter_id: '2', handle: 'two' },
            ],
        };
        const account = (uid: string) => ({ uid, displayName: uid, avatar: null });
        const linkedRelated = (uid: string, wallets = [walletProfile]) => ({
            ...EMPTY_RELATED,
            account: account(uid),
            walletProfiles: wallets,
        });
        const mockLookups = (byTwitterHandle: Record<string, unknown>) =>
            getAllRelatedProfilesWithDefault.mockImplementation(async ({ source, id }) =>
                source === Source.Twitter ? (byTwitterHandle[id] ?? EMPTY_RELATED) : pageRelated,
            );

        it('borrows the account from a linked X lookup that lists this profile', async () => {
            mockLookups({ one: linkedRelated('100') });

            const result = await getProfilePageData(Source.Wallet, WALLET);

            expect(result.relatedProfile.account).toMatchObject({ uid: '100' });
        });

        it('looks up the linked X account by handle, not by numeric id', async () => {
            mockLookups({ one: linkedRelated('100') });

            await getProfilePageData(Source.Wallet, WALLET);

            expect(getAllRelatedProfilesWithDefault).toHaveBeenCalledWith({ source: Source.Twitter, id: 'one' });
            expect(getAllRelatedProfilesWithDefault).not.toHaveBeenCalledWith({ source: Source.Twitter, id: '1' });
        });

        it('keeps none when two accounts claim the profile', async () => {
            mockLookups({ one: linkedRelated('100'), two: linkedRelated('200') });

            const result = await getProfilePageData(Source.Wallet, WALLET);

            expect(result.relatedProfile.account).toBeNull();
        });

        it("ignores an X account whose Firefly account doesn't list this profile", async () => {
            mockLookups({ one: linkedRelated('100', []) });

            const result = await getProfilePageData(Source.Wallet, WALLET);

            expect(result.relatedProfile.account).toBeNull();
        });

        it('skips the extra lookups when the profile has no Firefly account', async () => {
            getAllRelatedProfilesWithDefault.mockResolvedValue({ ...pageRelated, fireflyAccountId: '' });

            await getProfilePageData(Source.Wallet, WALLET);

            expect(getAllRelatedProfilesWithDefault).toHaveBeenCalledTimes(1);
        });
    });

    describe('wallet profile deadline fallback and metadata cache reuse', () => {
        const EVM_WALLET = '0x1111111111111111111111111111111111111111';
        const SOL_WALLET = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM';

        it('falls back to a default EVM wallet profile when related profiles time out on the server', async () => {
            withServerDeadline.mockResolvedValueOnce({ done: false });

            const result = await getProfilePageData(Source.Wallet, EVM_WALLET);

            expect(result.walletProfile).toMatchObject({
                address: EVM_WALLET,
                blockchain: NetworkType.Ethereum,
            });
        });

        it('falls back to a default Solana wallet profile when related profiles time out on the server', async () => {
            withServerDeadline.mockResolvedValueOnce({ done: false });

            const result = await getProfilePageData(Source.Wallet, SOL_WALLET);

            expect(result.walletProfile).toMatchObject({
                address: SOL_WALLET,
                blockchain: NetworkType.Solana,
            });
        });

        it('reuses the deadline-capped related-profile loader for wallet metadata', async () => {
            withServerDeadline.mockResolvedValueOnce({ done: false });

            const walletProfile = await getWalletProfilePageData(EVM_WALLET);

            expect(withServerDeadline).toHaveBeenCalledWith(expect.any(Function), 5_000);
            expect(walletProfile).toMatchObject({
                address: EVM_WALLET,
                blockchain: NetworkType.Ethereum,
            });
        });
    });
});
