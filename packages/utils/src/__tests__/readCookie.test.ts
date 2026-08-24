import { Locale, SiteCookies } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { normalizeLocale, readCookieValue, readLocaleFromCookie } from '../readCookie';

describe('readCookieValue', () => {
    it('reads a named cookie from a header or document.cookie string', () => {
        expect(readCookieValue(`${SiteCookies.Locale}=ja`, SiteCookies.Locale)).toBe('ja');
        expect(readCookieValue(`theme=dark; ${SiteCookies.Locale}=zh-Hans`, SiteCookies.Locale)).toBe('zh-Hans');
        expect(
            readCookieValue(`${SiteCookies.Locale}=en;${SiteCookies.FireflyRootClass}=dark`, SiteCookies.Locale),
        ).toBe('en');
    });

    it('decodes URI-encoded values', () => {
        expect(readCookieValue(`${SiteCookies.Locale}=zh-Hans`, SiteCookies.Locale)).toBe('zh-Hans');
        expect(readCookieValue(`${SiteCookies.Locale}=zh%2DHans`, SiteCookies.Locale)).toBe('zh-Hans');
    });

    it('returns empty when the cookie is missing', () => {
        expect(readCookieValue('', SiteCookies.Locale)).toBe('');
        expect(readCookieValue(`${SiteCookies.FireflyRootClass}=dark`, SiteCookies.Locale)).toBe('');
    });
});

describe('readLocaleFromCookie', () => {
    it('reads the host locale cookie', () => {
        expect(readLocaleFromCookie(`${SiteCookies.Locale}=ko`)).toBe('ko');
        expect(readLocaleFromCookie(`locale=en; ${SiteCookies.FireflyRootClass}=dark`)).toBe('en');
    });
});

describe('normalizeLocale', () => {
    it('keeps only supported locales', () => {
        expect(normalizeLocale(Locale.zhHans)).toBe(Locale.zhHans);
        expect(normalizeLocale('en')).toBe(Locale.en);
        expect(normalizeLocale('fr')).toBeUndefined();
        expect(normalizeLocale('')).toBeUndefined();
        expect(normalizeLocale(undefined)).toBeUndefined();
    });
});
