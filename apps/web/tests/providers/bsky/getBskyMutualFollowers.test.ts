import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getBskyMutualFollowers } from '#/providers/bsky/getBskyMutualFollowers.js';

const mocks = vi.hoisted(() => ({
    getKnownFollowers: vi.fn(),
    getBskyProfilesByIds: vi.fn(),
    holder: { session: null as null | { did: string }, agent: {} as unknown },
}));

mocks.holder.agent = { app: { bsky: { graph: { getKnownFollowers: mocks.getKnownFollowers } } } };

vi.mock('#/providers/bsky/SessionHolder.js', () => ({ bskySessionHolder: mocks.holder }));
vi.mock('#/providers/bsky/getBskyProfilesByIds.js', () => ({ getBskyProfilesByIds: mocks.getBskyProfilesByIds }));

describe('getBskyMutualFollowers', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.holder.session = null;
    });

    it('returns nothing without asking the AppView while signed out', async () => {
        const page = await getBskyMutualFollowers('did:plc:author');

        expect(page.data).toEqual([]);
        expect(page.nextIndicator).toBeUndefined();
        expect(mocks.getKnownFollowers).not.toHaveBeenCalled();
    });

    it('fetches known followers for a signed-in viewer', async () => {
        mocks.holder.session = { did: 'did:plc:viewer' };
        mocks.getKnownFollowers.mockResolvedValue({ data: { followers: [{ did: 'did:plc:a' }], cursor: 'next' } });
        mocks.getBskyProfilesByIds.mockResolvedValue([{ profileId: 'did:plc:a' }]);

        const page = await getBskyMutualFollowers('did:plc:author');

        expect(mocks.getKnownFollowers).toHaveBeenCalledWith(
            { actor: 'did:plc:author', cursor: undefined, limit: 20 },
            { signal: undefined },
        );
        expect(page.data).toEqual([{ profileId: 'did:plc:a' }]);
        expect(page.nextIndicator?.id).toBe('next');
    });
});
