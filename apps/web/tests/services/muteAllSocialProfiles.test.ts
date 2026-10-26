import { SessionType, Source, SourceInURL } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    getSessionFromStorage: vi.fn(),
    getAllPlatformProfileByIdentity: vi.fn(),
    fetchLensAccountsByUsernames: vi.fn(),
    muteBsky: vi.fn(),
    muteFarcaster: vi.fn(),
    muteLens: vi.fn(),
    muteTwitter: vi.fn(),
    blockWallet: vi.fn(),
}));

vi.mock('#/helpers/getSessionFromStorage.js', () => ({
    getSessionFromStorage: mocks.getSessionFromStorage,
}));
vi.mock('#/providers/firefly/endpoint/getAllPlatformProfileByIdentity.js', () => ({
    getAllPlatformProfileByIdentity: mocks.getAllPlatformProfileByIdentity,
}));
vi.mock('#/providers/lens/lensProfileApi.js', () => ({
    fetchLensAccountsByUsernames: mocks.fetchLensAccountsByUsernames,
}));
vi.mock('#/providers/bsky/SocialMedia.js', () => ({
    bskySocialMediaProvider: { muteProfile: mocks.muteBsky },
}));
vi.mock('#/providers/farcaster/SocialMedia.js', () => ({
    farcasterSocialMediaProvider: { blockProfile: mocks.muteFarcaster },
}));
vi.mock('#/providers/firefly/Wallet.js', () => ({
    fireflyWalletProvider: { blockWallet: mocks.blockWallet },
}));
vi.mock('#/providers/lens/SocialMedia.js', () => ({
    lensSocialMediaProvider: { muteProfile: mocks.muteLens },
}));
vi.mock('#/providers/twitter/SocialMedia.js', () => ({
    twitterSocialMediaProxy: { muteProfile: mocks.muteTwitter },
}));

import { muteAllSocialProfiles } from '#/services/muteAllSocialProfiles.js';

function profile(source: Source, id: string) {
    return { identity: { source, id } };
}

describe('muteAllSocialProfiles', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.getAllPlatformProfileByIdentity.mockResolvedValue([]);
        mocks.muteBsky.mockResolvedValue(true);
        mocks.muteFarcaster.mockResolvedValue(true);
        mocks.muteLens.mockResolvedValue(true);
        mocks.muteTwitter.mockResolvedValue(true);
        mocks.blockWallet.mockResolvedValue(true);
    });

    it('continues with Bsky, Farcaster, and wallets when a Lens session has no related Lens account', async () => {
        mocks.getSessionFromStorage.mockImplementation((type: SessionType) =>
            type === SessionType.Lens || type === SessionType.Bsky ? {} : null,
        );
        mocks.getAllPlatformProfileByIdentity.mockResolvedValue([
            profile(Source.Bsky, 'did:plc:alice'),
            profile(Source.Farcaster, '42'),
            profile(Source.Wallet, '0x1234'),
        ]);

        const result = await muteAllSocialProfiles({ source: Source.Twitter, id: '100' });

        expect(mocks.fetchLensAccountsByUsernames).not.toHaveBeenCalled();
        expect(mocks.muteBsky).toHaveBeenCalledWith('did:plc:alice');
        expect(mocks.muteFarcaster).toHaveBeenCalledWith('42');
        expect(mocks.blockWallet).toHaveBeenCalledWith('0x1234');
        expect(result).toEqual([
            { snsId: '100', snsPlatform: SourceInURL.Twitter },
            { snsId: 'did:plc:alice', snsPlatform: SourceInURL.Bsky },
            { snsId: '42', snsPlatform: SourceInURL.Farcaster },
            { snsId: '0x1234', snsPlatform: SourceInURL.Wallet },
        ]);
        expect(result.length).toBeGreaterThan(1);
    });

    it('still mutes Firefly-owned Farcaster and wallet targets without independent platform sessions', async () => {
        mocks.getAllPlatformProfileByIdentity.mockResolvedValue([
            profile(Source.Farcaster, '42'),
            profile(Source.Wallet, '0x1234'),
        ]);

        const result = await muteAllSocialProfiles({ source: Source.Farcaster, id: '42' });

        expect(mocks.muteFarcaster).toHaveBeenCalledWith('42');
        expect(mocks.blockWallet).toHaveBeenCalledWith('0x1234');
        expect(result.length).toBe(3);
    });

    it('tries every platform but rejects instead of reporting a false mute as successful', async () => {
        mocks.getSessionFromStorage.mockImplementation((type: SessionType) =>
            type === SessionType.Twitter || type === SessionType.Bsky ? {} : null,
        );
        mocks.getAllPlatformProfileByIdentity.mockResolvedValue([
            profile(Source.Twitter, '100'),
            profile(Source.Bsky, 'did:plc:alice'),
        ]);
        mocks.muteTwitter.mockResolvedValue(false);

        const result = muteAllSocialProfiles({ source: Source.Twitter, id: '100' });

        await expect(result).rejects.toThrow('Failed to mute all social profiles');
        expect(mocks.muteTwitter).toHaveBeenCalledWith('100');
        expect(mocks.muteBsky).toHaveBeenCalledWith('did:plc:alice');
    });

    it('resolves Lens usernames and mutes only accounts not already muted', async () => {
        mocks.getSessionFromStorage.mockImplementation((type: SessionType) => (type === SessionType.Lens ? {} : null));
        mocks.getAllPlatformProfileByIdentity.mockResolvedValue([
            profile(Source.Lens, 'alice'),
            profile(Source.Lens, 'bob'),
        ]);
        mocks.fetchLensAccountsByUsernames.mockResolvedValue([
            { address: '0x1234', operations: { isMutedByMe: true } },
            { address: '0x5678', operations: { isMutedByMe: false } },
        ]);

        const result = await muteAllSocialProfiles({ source: Source.Lens, id: 'alice' });

        expect(mocks.fetchLensAccountsByUsernames).toHaveBeenCalledWith({
            usernames: [{ localName: 'alice' }, { localName: 'bob' }],
        });
        expect(mocks.muteLens).toHaveBeenCalledExactlyOnceWith('0x5678');
        expect(result).toContainEqual({ snsId: '0x5678', snsPlatform: SourceInURL.Lens });
        expect(result).not.toContainEqual({ snsId: '0x1234', snsPlatform: SourceInURL.Lens });
    });

    it('looks up custom-namespace Lens accounts by address, separately from usernames', async () => {
        const address = '0xbeaa3cc4adcc1b0c669965ba3bae51b8f604e024';
        mocks.getSessionFromStorage.mockImplementation((type: SessionType) => (type === SessionType.Lens ? {} : null));
        mocks.getAllPlatformProfileByIdentity.mockResolvedValue([
            profile(Source.Lens, 'alice'),
            profile(Source.Lens, address),
        ]);
        mocks.fetchLensAccountsByUsernames.mockImplementation(async (request: { addresses?: string[] }) =>
            request.addresses
                ? [{ address, operations: { isMutedByMe: false } }]
                : [{ address: '0x1234', operations: { isMutedByMe: false } }],
        );

        await muteAllSocialProfiles({ source: Source.Lens, id: 'alice' });

        expect(mocks.fetchLensAccountsByUsernames).toHaveBeenCalledWith({ usernames: [{ localName: 'alice' }] });
        expect(mocks.fetchLensAccountsByUsernames).toHaveBeenCalledWith({ addresses: [address] });
        expect(mocks.muteLens).toHaveBeenCalledWith('0x1234');
        expect(mocks.muteLens).toHaveBeenCalledWith(address);
    });

    it('rejects when Lens account resolution fails but still attempts later platforms', async () => {
        mocks.getSessionFromStorage.mockImplementation((type: SessionType) =>
            type === SessionType.Lens || type === SessionType.Bsky ? {} : null,
        );
        mocks.getAllPlatformProfileByIdentity.mockResolvedValue([
            profile(Source.Lens, 'alice'),
            profile(Source.Bsky, 'did:plc:alice'),
        ]);
        mocks.fetchLensAccountsByUsernames.mockRejectedValue(new Error('Lens lookup failed'));

        const result = muteAllSocialProfiles({ source: Source.Lens, id: 'alice' });

        await expect(result).rejects.toThrow('Failed to mute all social profiles');
        expect(mocks.muteBsky).toHaveBeenCalledWith('did:plc:alice');
    });
});
