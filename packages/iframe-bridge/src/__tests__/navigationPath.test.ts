import { describe, expect, it } from 'vitest';

import { isHttpUrl, isSameOriginPath } from '#/navigationPath.js';

describe('isSameOriginPath', () => {
    it('accepts site-relative paths with query and hash', () => {
        expect(isSameOriginPath('/')).toBe(true);
        expect(isSameOriginPath('/polymarket/event/abc')).toBe(true);
        expect(isSameOriginPath('/token/ETH?chainId=1#top')).toBe(true);
        expect(isSameOriginPath('/tx/1/0xabc?polling=true&intent=true')).toBe(true);
    });

    it('rejects anything that leaves the origin', () => {
        expect(isSameOriginPath('https://evil.example/')).toBe(false);
        expect(isSameOriginPath('//evil.example/path')).toBe(false);
        expect(isSameOriginPath('/\\evil.example')).toBe(false);
        expect(isSameOriginPath('javascript:alert(1)')).toBe(false);
        expect(isSameOriginPath('profile/foo')).toBe(false);
        expect(isSameOriginPath('')).toBe(false);
    });

    it('rejects non-strings', () => {
        expect(isSameOriginPath(undefined)).toBe(false);
        expect(isSameOriginPath({ path: '/x' })).toBe(false);
    });
});

describe('isHttpUrl', () => {
    it('accepts http(s) URLs only', () => {
        expect(isHttpUrl('https://firefly.social/')).toBe(true);
        expect(isHttpUrl('http://localhost:3000/x')).toBe(true);
        expect(isHttpUrl('javascript:alert(1)')).toBe(false);
        expect(isHttpUrl('data:text/html,hi')).toBe(false);
        expect(isHttpUrl('/relative')).toBe(false);
        expect(isHttpUrl(42)).toBe(false);
    });
});
