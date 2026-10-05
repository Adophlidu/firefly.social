import { describe, expect, it } from 'vitest';

import { normalizeQuote } from '#/lib/assistantSelection.js';

describe('normalizeQuote', () => {
    it('trims the edges and collapses blank-line runs', () => {
        expect(normalizeQuote('\n  Heading\n\n\n\nBody line  \r\nnext\n')).toBe('Heading\n\nBody line\nnext');
    });

    it('is empty for whitespace only', () => {
        expect(normalizeQuote(' \n\t ')).toBe('');
    });
});
