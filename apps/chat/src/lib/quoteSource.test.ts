import { describe, expect, it } from 'vitest';

import { locateQuote } from '#/lib/quoteSource.js';

describe('locateQuote', () => {
    it('finds a quote inside one chunk', () => {
        expect(locateQuote(['Hello brave world'], 'brave')).toEqual({
            startIndex: 0,
            startOffset: 6,
            endIndex: 0,
            endOffset: 11,
        });
    });

    it('spans chunks and ignores line breaks added at block boundaries', () => {
        expect(locateQuote(['Title', 'First line', ' and more'], 'Title\n\nFirst line and')).toEqual({
            startIndex: 0,
            startOffset: 0,
            endIndex: 2,
            endOffset: 4,
        });
    });

    it('is null when the quote is missing or blank', () => {
        expect(locateQuote(['Hello'], 'bye')).toBeNull();
        expect(locateQuote(['Hello'], ' \n ')).toBeNull();
    });
});
