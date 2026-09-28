import { describe, expect, it } from 'vitest';

import { isMobileUserAgent } from '#/helpers/isMobileUserAgent.js';

const ANDROID_CHROME =
    'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36';
const IPHONE_SAFARI =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1';
const IPAD_SAFARI = 'Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
const MAC_CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36';
const WINDOWS_EDGE =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0';

describe('isMobileUserAgent', () => {
    it('recognizes Android and iOS browsers', () => {
        expect(isMobileUserAgent(ANDROID_CHROME)).toBe(true);
        expect(isMobileUserAgent(IPHONE_SAFARI)).toBe(true);
        expect(isMobileUserAgent(IPAD_SAFARI)).toBe(true);
    });

    it('treats desktop browsers as not mobile', () => {
        expect(isMobileUserAgent(MAC_CHROME)).toBe(false);
        expect(isMobileUserAgent(WINDOWS_EDGE)).toBe(false);
    });

    it('treats a missing header as not mobile', () => {
        expect(isMobileUserAgent(null)).toBe(false);
        expect(isMobileUserAgent(undefined)).toBe(false);
        expect(isMobileUserAgent('')).toBe(false);
    });
});
