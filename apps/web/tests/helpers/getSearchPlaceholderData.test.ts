import { describe, expect, it } from 'vitest';

import { getSearchPlaceholderData, isSearchKeywordContinuation } from '#/helpers/getSearchPlaceholderData.js';

describe('getSearchPlaceholderData', () => {
    const previousQuery = { meta: { search: 'good' } };

    it('reuses data when the new keyword extends the previous keyword', () => {
        expect(getSearchPlaceholderData('goodb', ['previous'], previousQuery)).toEqual(['previous']);
    });

    it.each(['goo', 'bad'])('does not reuse data when the keyword changes to %s', (keyword) => {
        expect(getSearchPlaceholderData(keyword, ['previous'], previousQuery)).toBeUndefined();
    });

    it('requires a strict keyword extension', () => {
        expect(isSearchKeywordContinuation('goodb', 'good')).toBe(true);
        expect(isSearchKeywordContinuation('good', 'good')).toBe(false);
        expect(isSearchKeywordContinuation('goo', 'good')).toBe(false);
    });
});
