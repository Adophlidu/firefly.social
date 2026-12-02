import { SearchType } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { resolveExploreSearchType } from '#/helpers/resolveExploreSearchType.js';

describe('resolveExploreSearchType', () => {
    it.each([
        ['/explore/tokens/trending', SearchType.Tokens],
        ['/explore/tokens', SearchType.Tokens],
        ['/explore/users/farcaster', SearchType.Profiles],
        ['/explore/clubs/lens', SearchType.Clubs],
        ['/explore/prediction/trending', SearchType.Prediction],
    ])('maps %s to %s', (pathname, expected) => {
        expect(resolveExploreSearchType(pathname)).toBe(expected);
    });

    it.each(['/explore/truth-social', '/explore/projects', '/explore', '/posts', '/token/cex/btc'])(
        'returns undefined for %s',
        (pathname) => {
            expect(resolveExploreSearchType(pathname)).toBeUndefined();
        },
    );
});
