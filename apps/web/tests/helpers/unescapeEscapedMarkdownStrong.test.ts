import { describe, expect, it } from 'vitest';

import { unescapeEscapedMarkdownStrong } from '#/helpers/unescapeEscapedMarkdownStrong.js';

describe('unescapeEscapedMarkdownStrong', () => {
    it('restores escaped strong markers and leaves a lone escaped asterisk', () => {
        expect(
            unescapeEscapedMarkdownStrong(
                '第四季将于\\*\\*6 月 16 日 12:00:00 UTC（中午）\\*\\*结束。约 300 万 TAIKO\\*',
            ),
        ).toBe('第四季将于**6 月 16 日 12:00:00 UTC（中午）**结束。约 300 万 TAIKO\\*');
    });

    it('leaves already-valid strong emphasis unchanged', () => {
        expect(unescapeEscapedMarkdownStrong('**第四季完结**')).toBe('**第四季完结**');
    });
});
