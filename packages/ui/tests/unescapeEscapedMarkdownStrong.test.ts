import { describe, expect, it } from 'vitest';

import { unescapeEscapedMarkdownStrong } from '#/markup/unescapeEscapedMarkdownStrong.js';

describe('unescapeEscapedMarkdownStrong', () => {
    it('turns escaped \\*\\* back into **', () => {
        expect(unescapeEscapedMarkdownStrong('a \\*\\*bold\\*\\* word')).toBe('a **bold** word');
    });

    it('leaves already-unescaped strong and single escaped asterisks alone', () => {
        expect(unescapeEscapedMarkdownStrong('**bold** and \\*italic\\*')).toBe('**bold** and \\*italic\\*');
    });

    it('is a no-op on plain text', () => {
        expect(unescapeEscapedMarkdownStrong('nothing to do here')).toBe('nothing to do here');
    });
});
