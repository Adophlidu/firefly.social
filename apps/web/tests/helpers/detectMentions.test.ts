import { beforeEach, describe, expect, it, vi } from 'vitest';

import { detectMentionsForLens } from '#/helpers/detectMentions.js';

const mocks = vi.hoisted(() => ({ fetchLensAccountsByUsernames: vi.fn() }));
vi.mock('#/providers/lens/lensProfileApi.js', () => ({
    fetchLensAccountsByUsernames: mocks.fetchLensAccountsByUsernames,
}));

beforeEach(() => vi.clearAllMocks());

describe('detectMentionsForLens', () => {
    it('resolves distinct bare usernames publicly and preserves unknown mentions', async () => {
        mocks.fetchLensAccountsByUsernames.mockResolvedValue([
            { username: { localName: 'alice', value: 'lens/alice' } },
        ]);

        await expect(
            detectMentionsForLens(['Hello @alice', '@alice again', '@unknown', '@lens/alice']),
        ).resolves.toEqual(['Hello @lens/alice', '@lens/alice again', '@unknown', '@lens/alice']);
        expect(mocks.fetchLensAccountsByUsernames).toHaveBeenCalledExactlyOnceWith(
            { usernames: [{ localName: 'alice' }, { localName: 'unknown' }] },
            undefined,
            { withSession: false },
        );
    });

    it('does not query when there are no bare mentions', async () => {
        await expect(detectMentionsForLens('Hello world')).resolves.toEqual(['Hello world']);
        expect(mocks.fetchLensAccountsByUsernames).not.toHaveBeenCalled();
    });

    it('propagates lookup errors to the posting flow fallback', async () => {
        mocks.fetchLensAccountsByUsernames.mockRejectedValue(new Error('Lookup failed'));
        await expect(detectMentionsForLens('@alice')).rejects.toThrow('Lookup failed');
    });
});
