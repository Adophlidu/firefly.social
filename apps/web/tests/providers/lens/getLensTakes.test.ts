import { describe, expect, test, vi } from 'vitest';

const { fetchLensPosts } = vi.hoisted(() => ({ fetchLensPosts: vi.fn() }));
vi.mock('#/providers/lens/lensPostQueryApi.js', () => ({ fetchLensPosts }));

import { LTP1_TAKES_FILTER } from '#/helpers/ltp1/queries.js';
import { FIREFLY_LENS_APP_ADDRESS } from '#/helpers/takes/take.js';
import { buildTakesPostsFilter, getLensTakes } from '#/providers/lens/getLensTakes.js';
import { PostType } from '#/providers/lens/lensEnums.js';

const TAKES_BASE = {
    apps: [FIREFLY_LENS_APP_ADDRESS],
    postTypes: [PostType.Root, PostType.Quote],
    metadata: { tags: LTP1_TAKES_FILTER },
};

describe('buildTakesPostsFilter', () => {
    test('Discover asks for every Firefly-app Take, with no account-score floor', () => {
        expect(buildTakesPostsFilter({ kind: 'discover' })).toEqual(TAKES_BASE);
    });

    test('an author list is lowercased, deduplicated and has no score floor', () => {
        expect(buildTakesPostsFilter({ kind: 'authors', authors: ['0xAbC', '0xabc', '0xDEF'] })).toEqual({
            ...TAKES_BASE,
            authors: ['0xabc', '0xdef'],
        });
    });

    test('keeps the author list within the 50 addresses Lens accepts', () => {
        const authors = Array.from({ length: 60 }, (_, index) => `0x${index.toString(16).padStart(40, '0')}`);
        expect(buildTakesPostsFilter({ kind: 'authors', authors })?.authors).toHaveLength(50);
    });

    test('no authors means no query: Lens rejects an empty list', () => {
        expect(buildTakesPostsFilter({ kind: 'authors', authors: [] })).toBeNull();
    });

    test('filters by the six type tags with oneOf', () => {
        expect(LTP1_TAKES_FILTER).toEqual({
            oneOf: [
                'ltp1/type/polymarket-market',
                'ltp1/type/polymarket-trade',
                'ltp1/type/token-swap',
                'ltp1/type/hyperliquid-perp-market',
                'ltp1/type/hyperliquid-perp-trade',
                'ltp1/type/onchain-asset',
            ],
        });
    });
});

describe('getLensTakes', () => {
    test('returns an empty last page without calling Lens when there are no authors', async () => {
        fetchLensPosts.mockClear();
        const page = await getLensTakes({ kind: 'authors', authors: [] });
        expect(fetchLensPosts).not.toHaveBeenCalled();
        expect(page.data).toEqual([]);
        expect(page.nextIndicator).toBeUndefined();
    });

    test('passes the cursor and the next page indicator through', async () => {
        fetchLensPosts.mockClear();
        fetchLensPosts.mockResolvedValueOnce({ items: [], pageInfo: { next: 'cursor-2' } });
        const page = await getLensTakes({ kind: 'discover' });
        expect(fetchLensPosts).toHaveBeenCalledWith(
            expect.objectContaining({ cursor: undefined, filter: expect.objectContaining({ apps: TAKES_BASE.apps }) }),
            undefined,
        );
        expect(page.nextIndicator?.id).toBe('cursor-2');
    });
});
