import { describe, expect, it } from 'vitest';

import { normalizeCoinIconSvg } from '#/helpers/perps/normalizeCoinIconSvg.js';

describe('normalizeCoinIconSvg', () => {
    it('sizes an icon that states only a viewBox', () => {
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4091.27 4091.73"><g/></svg>';
        expect(normalizeCoinIconSvg(svg, 128)).toBe(
            '<svg width="128" height="128" viewBox="0 0 4091.27 4091.73" xmlns="http://www.w3.org/2000/svg"><g/></svg>',
        );
    });

    it('replaces the stated size and keeps the viewBox', () => {
        const svg = '<svg width="56" height="56" viewBox="0 0 56 56" fill="none"><path d="M0 0"/></svg>';
        expect(normalizeCoinIconSvg(svg, 128)).toBe(
            '<svg width="128" height="128" viewBox="0 0 56 56" fill="none"><path d="M0 0"/></svg>',
        );
    });

    it('derives the viewBox from the size when there is none', () => {
        const svg = '<?xml version="1.0"?><svg width="148" height="148"><circle r="74"/></svg>';
        expect(normalizeCoinIconSvg(svg, 64)).toBe(
            '<?xml version="1.0"?><svg width="64" height="64" viewBox="0 0 148 148"><circle r="74"/></svg>',
        );
    });

    it('returns null without an svg root or without any dimensions', () => {
        expect(normalizeCoinIconSvg('<html></html>', 64)).toBeNull();
        expect(normalizeCoinIconSvg('<svg><g/></svg>', 64)).toBeNull();
    });
});
