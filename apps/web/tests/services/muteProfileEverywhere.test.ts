import { Source, SourceInURL } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    muteProfileAll: vi.fn(),
    muteAllSocialProfiles: vi.fn(),
}));

vi.mock('#/providers/firefly/endpoint/muteProfileAll.js', () => ({ muteProfileAll: mocks.muteProfileAll }));
vi.mock('#/services/muteAllSocialProfiles.js', () => ({
    muteAllSocialProfiles: mocks.muteAllSocialProfiles,
}));

import { muteProfileEverywhere } from '#/services/muteProfileEverywhere.js';

describe('muteProfileEverywhere', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.muteProfileAll.mockResolvedValue(undefined);
        mocks.muteAllSocialProfiles.mockResolvedValue([]);
    });

    it('attempts platform mutes when the Firefly mute request fails', async () => {
        const fireflyError = new Error('Unauthorized');
        mocks.muteProfileAll.mockRejectedValue(fireflyError);
        mocks.muteAllSocialProfiles.mockResolvedValue([
            { snsId: '0x123', snsPlatform: SourceInURL.Lens },
            { snsId: '42', snsPlatform: SourceInURL.Farcaster },
        ]);
        const identity = { source: Source.Twitter, id: '1430620514343661571' };

        const result = await muteProfileEverywhere(identity);

        expect(mocks.muteProfileAll).toHaveBeenCalledWith(identity);
        expect(mocks.muteAllSocialProfiles).toHaveBeenCalledWith(identity);
        expect(result).toEqual({
            relationships: [
                { snsId: '0x123', snsPlatform: SourceInURL.Lens },
                { snsId: '42', snsPlatform: SourceInURL.Farcaster },
            ],
            errors: [fireflyError],
        });
    });

    it('retains the Firefly mute when a platform mute fails', async () => {
        const platformError = new Error('Failed to mute Lens');
        mocks.muteAllSocialProfiles.mockRejectedValue(platformError);
        const identity = { source: Source.Twitter, id: '1430620514343661571' };

        const result = await muteProfileEverywhere(identity);

        expect(mocks.muteProfileAll).toHaveBeenCalledWith(identity);
        expect(mocks.muteAllSocialProfiles).toHaveBeenCalledWith(identity);
        expect(result).toEqual({
            relationships: [{ snsId: identity.id, snsPlatform: identity.source }],
            errors: [platformError],
        });
    });

    it('returns Firefly and platform relationships after every mute succeeds', async () => {
        mocks.muteAllSocialProfiles.mockResolvedValue([
            { snsId: '1430620514343661571', snsPlatform: SourceInURL.Twitter },
            { snsId: '0x123', snsPlatform: SourceInURL.Lens },
        ]);
        const identity = { source: Source.Twitter, id: '1430620514343661571' };

        await expect(muteProfileEverywhere(identity)).resolves.toEqual({
            relationships: [
                { snsId: '1430620514343661571', snsPlatform: SourceInURL.Twitter },
                { snsId: '0x123', snsPlatform: SourceInURL.Lens },
                { snsId: identity.id, snsPlatform: identity.source },
            ],
            errors: [],
        });
    });
});
