import { createIndicator, createNextIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { searchActors } = vi.hoisted(() => ({
    searchActors: vi.fn(),
}));

vi.mock('#/providers/bsky/SessionHolder.js', () => ({
    bskySessionHolder: { agent: { searchActors } },
}));

vi.mock('#/providers/bsky/formatBskyProfile.js', () => ({
    formatBskyProfile: (x: unknown) => x,
}));

import { searchBskyProfiles } from '#/providers/bsky/searchBskyProfiles.js';

describe('searchBskyProfiles', () => {
    beforeEach(() => {
        searchActors.mockReset();
        searchActors.mockResolvedValue({ success: true, data: { actors: [], cursor: 'next-cursor' } });
    });

    test('omits the cursor on the first page', async () => {
        await searchBskyProfiles('pr-ep', createIndicator(undefined, undefined, 10));

        expect(searchActors).toHaveBeenCalledWith({ q: 'pr-ep', limit: 10, cursor: undefined }, { signal: undefined });
    });

    test('passes the server cursor on later pages', async () => {
        await searchBskyProfiles('pr-ep', createNextIndicator(createIndicator(), 'next-cursor'));

        expect(searchActors).toHaveBeenCalledWith(
            { q: 'pr-ep', limit: 20, cursor: 'next-cursor' },
            { signal: undefined },
        );
    });
});
