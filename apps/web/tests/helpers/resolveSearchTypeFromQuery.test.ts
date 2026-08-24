import { SearchType } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { resolveSearchTypeFromQuery } from '#/helpers/resolveSearchTypeFromQuery.js';

describe('resolveSearchTypeFromQuery', () => {
    it('keeps a valid EVM address in the current token search', () => {
        expect(resolveSearchTypeFromQuery('0x431a3bee82e2ca41e49895cbece5bb0f76a89b7a', false, SearchType.Tokens)).toBe(
            SearchType.Tokens,
        );
    });

    it('keeps a valid Solana address in the current token search', () => {
        expect(
            resolveSearchTypeFromQuery('So11111111111111111111111111111111111111112', false, SearchType.Tokens),
        ).toBe(SearchType.Tokens);
    });

    it('preserves address auto-routing outside a token search', () => {
        expect(resolveSearchTypeFromQuery('0x431a3bee82e2ca41e49895cbece5bb0f76a89b7a')).toBe(SearchType.Posts);
    });
});
