import { describe, expect, it } from 'vitest';

import { decodeHtmlEntities } from '#/decodeHtmlEntities.js';

describe('decodeHtmlEntities', () => {
    it('decodes named, decimal and hex entities', () => {
        expect(decodeHtmlEntities('S&amp;P &lt;x&gt; &quot;a&quot; &#39;b&#x27; &#8226;')).toBe(`S&P <x> "a" 'b' •`);
    });

    it('keeps unknown or invalid entities and plain text', () => {
        expect(decodeHtmlEntities('AT&T &copy; &#0; &#x110000;')).toBe('AT&T &copy; &#0; &#x110000;');
    });
});
