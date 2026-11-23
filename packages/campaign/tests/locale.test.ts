import { describe, expect, it } from 'vitest';

import { mapAccountConnectionToProfile } from '#/app/account.js';
import { getPaginationPages } from '#/helpers/getPaginationPages.js';
import { resolveLanguageLocale, resolveLocaleFromCookie } from '#/i18n/locale.js';

describe('locale', () => {
    it('maps language tags onto the shipped locales', () => {
        expect(resolveLanguageLocale('zh-TW')).toBe('zh-Hant');
        expect(resolveLanguageLocale('zh-CN')).toBe('zh-Hans');
        expect(resolveLanguageLocale('ja')).toBe('en');
        expect(resolveLanguageLocale(undefined)).toBe('en');
    });

    it('prefers a valid cookie and ignores locales the app lacks', () => {
        expect(resolveLocaleFromCookie('zh-Hant', 'en-US')).toBe('zh-Hant');
        expect(resolveLocaleFromCookie('ko', 'zh-HK,en;q=0.8')).toBe('zh-Hant');
    });
});

describe('mapAccountConnectionToProfile', () => {
    it('picks the connected account and builds a letter fallback', () => {
        expect(
            mapAccountConnectionToProfile({
                account: [
                    { connected: false, uid: 'x' },
                    { connected: true, uid: '42', displayName: ' bob ', avatar: '' },
                ],
            }),
        ).toEqual({ nickname: 'bob', avatar: { url: '', fallback: 'B' } });
    });
});

describe('getPaginationPages', () => {
    it('collapses long ranges around the current page', () => {
        expect(getPaginationPages(1, 5)).toEqual([1, 2, 3, 4, 5]);
        expect(getPaginationPages(6, 20)).toEqual([1, '...', 5, 6, 7, '...', 20]);
        expect(getPaginationPages(19, 20)).toEqual([1, '...', 16, 17, 18, 19, 20]);
    });
});
