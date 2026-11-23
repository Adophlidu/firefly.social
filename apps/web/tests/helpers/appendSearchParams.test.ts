import { describe, expect, it } from 'vitest';

import { appendSearchParams } from '#/helpers/appendSearchParams.js';

describe('appendSearchParams', () => {
    it('returns the pathname when there are no params', () => {
        expect(appendSearchParams('/profile/firefly/1', {})).toBe('/profile/firefly/1');
    });

    it('keeps tracking params, repeated keys included', () => {
        expect(appendSearchParams('/a', { ref: 'abc', utm_source: 'x', tag: ['1', '2'] })).toBe(
            '/a?ref=abc&utm_source=x&tag=1&tag=2',
        );
    });

    it('drops omitted and undefined keys', () => {
        expect(appendSearchParams('/a', { _internal: 'true', ref: 'abc', none: undefined }, ['_internal'])).toBe(
            '/a?ref=abc',
        );
    });
});
