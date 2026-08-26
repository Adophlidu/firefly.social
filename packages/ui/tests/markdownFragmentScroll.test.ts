import { describe, expect, it, vi } from 'vitest';

import { handleMarkdownFragmentClick, isMarkdownFragmentHref } from '#/markdownFragmentScroll.js';

describe('isMarkdownFragmentHref', () => {
    it('accepts same-document footnote hashes and rejects everything else', () => {
        expect(isMarkdownFragmentHref('#user-content-fn-1')).toBe(true);
        expect(isMarkdownFragmentHref('#user-content-fnref-2')).toBe(true);
        expect(isMarkdownFragmentHref('#')).toBe(false);
        expect(isMarkdownFragmentHref('#/path')).toBe(false);
        expect(isMarkdownFragmentHref('https://example.com#fn-1')).toBe(false);
    });
});

describe('handleMarkdownFragmentClick', () => {
    it('prevents native hash navigation so nested chat scrollers do not jump to the top', () => {
        const preventDefault = vi.fn();
        expect(handleMarkdownFragmentClick({ preventDefault }, '#user-content-fn-1')).toBe(true);
        expect(preventDefault).toHaveBeenCalledOnce();
        expect(handleMarkdownFragmentClick({ preventDefault }, 'https://example.com')).toBe(false);
    });
});
