import { describe, expect, it } from 'vitest';

import { locateQuote, mergeLineRects } from '#/lib/quoteSource.js';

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

describe('mergeLineRects', () => {
    it('joins fragments on one line and keeps lines apart', () => {
        expect(
            mergeLineRects([
                { top: 0, left: 40, width: 30, height: 20 },
                { top: 24, left: 0, width: 50, height: 20 },
                { top: 1, left: 0, width: 40, height: 18 },
                { top: 0, left: 80, width: 0, height: 20 },
            ]),
        ).toEqual([
            { top: 0, left: 0, width: 70, height: 20 },
            { top: 24, left: 0, width: 50, height: 20 },
        ]);
    });
});
